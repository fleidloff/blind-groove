// Tone.js playback engine. Renders an Arrangement as a seamless loop using
// synthesized instruments (drums, bass, e-piano-ish comping). Tone is imported
// lazily inside the browser so it never touches `window` during the static
// prerender that `next build` performs.

import type { Arrangement, DrumPattern } from "./types";

type ToneModule = typeof import("tone");

export type EngineState = "idle" | "loading" | "ready" | "playing";

// Sampled electric bass from nbrosowsky/tonejs-instruments (bundled under
// public/samples/bass-electric). Maps note name -> sample filename.
const BASS_SAMPLE_FILES: Record<string, string> = {
  "A#1": "As1.mp3",
  "A#2": "As2.mp3",
  "A#3": "As3.mp3",
  "A#4": "As4.mp3",
  "C#1": "Cs1.mp3",
  "C#2": "Cs2.mp3",
  "C#3": "Cs3.mp3",
  "C#4": "Cs4.mp3",
  "C#5": "Cs5.mp3",
  E1: "E1.mp3",
  E2: "E2.mp3",
  E3: "E3.mp3",
  E4: "E4.mp3",
  G1: "G1.mp3",
  G2: "G2.mp3",
  G3: "G3.mp3",
  G4: "G4.mp3",
};
// Served under the Pages basePath in production, root in dev.
const BASS_SAMPLE_BASE = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/samples/bass-electric/`;

/**
 * Warp a beat position for swing. `swing` is where the off-beat "&" lands within
 * the beat: 0.5 = straight (identity), ~0.62 = shuffle (late off-beat). Operates
 * on the fractional part so integer beats — and bar boundaries — stay put.
 */
function swingBeat(beatPos: number, swing: number): number {
  if (swing === 0.5) return beatPos;
  const beat = Math.floor(beatPos);
  const frac = beatPos - beat;
  const f =
    frac <= 0.5
      ? (frac / 0.5) * swing
      : swing + ((frac - 0.5) / 0.5) * (1 - swing);
  return beat + f;
}

export class AudioEngine {
  private Tone: ToneModule | null = null;
  private arrangement: Arrangement | null = null;
  private barIndex = 0;

  // Instruments
  private kick: any = null;
  private snare: any = null;
  private hat: any = null;
  private bass: any = null;
  private keys: any = null;
  private keysFx: any = null;
  private masterReverb: any = null;
  /** Preloaded electric-bass sample buffers (loaded once, reused every round). */
  private bassBuffers: any = null;

  private masterLoop: any = null;

  state: EngineState = "idle";
  /** Called with the (0-based) loop pass index at each loop boundary. */
  onLoop: ((index: number) => void) | null = null;

  /** Kick off the audio context + preload bass samples. Follows a user gesture. */
  async init(): Promise<void> {
    if (this.Tone) return;
    this.state = "loading";
    const Tone = await import("tone");
    await Tone.start();
    this.Tone = Tone;
    // Load the electric-bass samples once. The Sampler is rebuilt from these
    // cached buffers each round, so rebuilds stay instant and the dispose-on-stop
    // path (immediate silence) is unaffected.
    this.bassBuffers = new Tone.ToneAudioBuffers({
      urls: BASS_SAMPLE_FILES,
      baseUrl: BASS_SAMPLE_BASE,
    });
    await Tone.loaded();
    this.state = "ready";
  }

  /** Dispose the current instruments (clears any pending scheduled envelopes). */
  private disposeInstruments(): void {
    [
      this.kick,
      this.snare,
      this.hat,
      this.bass,
      this.keys,
      this.keysFx,
      this.masterReverb,
    ].forEach((n) => n?.dispose?.());
    this.kick = this.snare = this.hat = this.bass = this.keys = null;
    this.keysFx = null;
    this.masterReverb = null;
  }

  private buildInstruments(): void {
    const Tone = this.Tone!;
    // Rebuild from scratch so no stale, far-future scheduled events remain on
    // the monophonic drum/bass voices (which require strictly increasing times).
    this.disposeInstruments();

    this.masterReverb = new Tone.Reverb({ decay: 1.4, wet: 0.14 }).toDestination();

    // Drums
    this.kick = new Tone.MembraneSynth({
      pitchDecay: 0.03,
      octaves: 6,
      envelope: { attack: 0.001, decay: 0.32, sustain: 0, release: 0.2 },
      volume: -4,
    }).connect(this.masterReverb);

    this.snare = new Tone.NoiseSynth({
      noise: { type: "white" },
      envelope: { attack: 0.001, decay: 0.16, sustain: 0, release: 0.03 },
      volume: -12,
    }).connect(this.masterReverb);

    const hatFilter = new Tone.Filter(7000, "highpass").connect(
      this.masterReverb,
    );
    this.hat = new Tone.NoiseSynth({
      noise: { type: "white" },
      envelope: { attack: 0.001, decay: 0.045, sustain: 0, release: 0.02 },
      volume: -20,
    }).connect(hatFilter);

    // Bass — sampled electric bass (Tone.Sampler), built from the preloaded
    // buffers so construction is instant. Sampler pitch-shifts from the nearest
    // sample, so the whole bass range is covered.
    const bassUrls: Record<string, unknown> = {};
    for (const note of Object.keys(BASS_SAMPLE_FILES)) {
      bassUrls[note] = this.bassBuffers.get(note);
    }
    this.bass = new Tone.Sampler({
      urls: bassUrls as Record<string, any>,
      release: 0.5,
      volume: 0,
    }).toDestination();

    // Keys — FM electric piano (Rhodes-style). A short, bright FM attack over a
    // sustaining sine body gives the classic "bark then bell" tone, run through
    // a chorus for that electric-piano shimmer. Kept prominent in the mix.
    this.keysFx = new Tone.Chorus({
      frequency: 1.2,
      delayTime: 3.5,
      depth: 0.6,
      wet: 0.35,
    })
      .connect(this.masterReverb)
      .start();
    this.keys = new Tone.PolySynth(Tone.FMSynth, {
      harmonicity: 3,
      modulationIndex: 12,
      oscillator: { type: "sine" },
      envelope: { attack: 0.002, decay: 1.1, sustain: 0.28, release: 1.2 },
      modulation: { type: "sine" },
      modulationEnvelope: {
        attack: 0.002,
        decay: 0.35,
        sustain: 0,
        release: 0.4,
      },
      volume: -5,
    }).connect(this.keysFx);
  }

  /** Load an arrangement and prepare the master loop (does not start playback). */
  load(arrangement: Arrangement): void {
    if (!this.Tone) throw new Error("Engine not initialised");
    const Tone = this.Tone;
    this.stop();
    this.arrangement = arrangement;
    this.barIndex = 0;

    Tone.Transport.cancel(0);
    Tone.Transport.bpm.value = arrangement.tempo;
    Tone.Transport.timeSignature = arrangement.beatsPerBar;

    this.masterLoop?.dispose();
    // Fresh instruments each round → clean scheduling timeline.
    this.buildInstruments();

    const bars = arrangement.bars;
    const beatsPerBar = arrangement.beatsPerBar;

    const swing = arrangement.swing ?? 0.5;
    // Convert a 0-indexed beat position (from loop start) to an absolute time,
    // applying swing.
    const at = (time: number, beatPos: number, spb: number) =>
      time + swingBeat(beatPos, swing) * spb;

    const variations = arrangement.drumVariations.length
      ? arrangement.drumVariations
      : [arrangement.drums];

    // Schedule ONE bar per fire (interval "1m"). Because only a single bar is
    // scheduled ahead, a tempo change (Transport.bpm ramp) takes effect on the
    // next downbeat instead of the next full loop.
    this.masterLoop = new Tone.Loop((time: number) => {
      const spb = Tone.Time("4n").toSeconds(); // seconds per beat at current BPM
      const absBar = this.barIndex;
      this.barIndex += 1;
      const passIndex = Math.floor(absBar / bars);
      const barInLoop = absBar % bars;
      const loBeat = barInLoop * beatsPerBar; // this bar's first beat, loop-relative
      const hiBeat = loBeat + beatsPerBar;

      // Drums for this bar (position is 1-indexed within the bar).
      const pattern: DrumPattern = variations[passIndex % variations.length];
      for (const pos of pattern.kick) {
        this.kick.triggerAttackRelease("C1", "8n", at(time, pos - 1, spb), 0.9);
      }
      for (const pos of pattern.snare) {
        this.snare.triggerAttackRelease("16n", at(time, pos - 1, spb), 0.8);
      }
      for (const pos of pattern.hats) {
        this.hat.triggerAttackRelease("32n", at(time, pos - 1, spb), 0.5);
      }

      // Bass + keys events that fall inside this bar (offset to the bar start).
      for (const ev of arrangement.bass) {
        if (ev.time < loBeat || ev.time >= hiBeat) continue;
        this.bass.triggerAttackRelease(ev.note, ev.dur * spb, at(time, ev.time - loBeat, spb), ev.vel);
      }
      for (const ev of arrangement.keys) {
        if (ev.time < loBeat || ev.time >= hiBeat) continue;
        this.keys.triggerAttackRelease(ev.notes, ev.dur * spb, at(time, ev.time - loBeat, spb), ev.vel);
      }

      // Notify UI once per loop pass (on the downbeat of bar 0).
      if (this.onLoop && barInLoop === 0) {
        const cb = this.onLoop;
        Tone.Draw.schedule(() => cb(passIndex), time);
      }
    }, "1m");

    this.masterLoop.start(0);
  }

  async play(): Promise<void> {
    if (!this.Tone) await this.init();
    if (!this.arrangement) return;
    // If we were hard-stopped (instruments + loop torn down for an instant
    // silence), rebuild before starting again.
    if (!this.masterLoop) this.load(this.arrangement);
    this.Tone!.Transport.start();
    this.state = "playing";
  }

  stop(): void {
    if (!this.Tone) return;
    const T = this.Tone.Transport;
    T.stop();
    T.cancel(0);
    T.position = 0;
    this.barIndex = 0;
    // Stop *immediately*: scheduled notes live on the synths' timeline, and
    // Transport.stop() doesn't cancel those. Tearing down the loop + instruments
    // severs every pending and ringing note so playback halts the instant Stop
    // is pressed. play()/load() rebuild them.
    this.masterLoop?.dispose();
    this.masterLoop = null;
    this.disposeInstruments();
    this.state = this.arrangement ? "ready" : "idle";
  }

  setTempo(bpm: number): void {
    if (!this.Tone) return;
    this.Tone.Transport.bpm.rampTo(bpm, 0.1);
    if (this.arrangement) this.arrangement.tempo = bpm;
  }

  dispose(): void {
    this.stop();
    this.masterLoop?.dispose();
    this.disposeInstruments();
    this.bassBuffers?.dispose?.();
    this.bassBuffers = null;
    this.Tone = null;
    this.state = "idle";
  }
}
