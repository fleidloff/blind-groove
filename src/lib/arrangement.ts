// Resolves an abstract Template + a randomly chosen hidden key into a concrete
// Arrangement: fully spelled chord chart, generated bass line, comping voicings,
// and drum patterns. This is the deterministic-given-a-seed "arranger" that
// replaces the brief's runtime LLM (which can't run on static GitHub Pages).

import {
  makeKeyInfo,
  midiToNote,
  scaleNotes,
  shouldPreferFlat,
  tonicName,
  type KeyInfo,
} from "./theory";
import { getTemplate, type Template } from "./templates";
import type {
  Arrangement,
  BassEvent,
  ChordSpec,
  Difficulty,
  KeysEvent,
  Style,
} from "./types";

// Chord suffix -> chord-tone intervals (semitones above the chord root).
const CHORD_INTERVALS: Record<string, number[]> = {
  "": [0, 4, 7],
  maj7: [0, 4, 7, 11],
  maj9: [0, 4, 7, 11, 14],
  m7: [0, 3, 7, 10],
  m9: [0, 3, 7, 10, 14],
  "7": [0, 4, 7, 10],
  "9": [0, 4, 7, 10, 14],
  m7b5: [0, 3, 6, 10],
};

function chordIntervals(suffix: string): number[] {
  return CHORD_INTERVALS[suffix] ?? CHORD_INTERVALS[""];
}

// --- Randomness (seedable so a "round" is reproducible if needed) -----------

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(rng: () => number, arr: T[]): T {
  return arr[Math.floor(rng() * arr.length)];
}

function randInt(rng: () => number, lo: number, hi: number): number {
  return Math.floor(rng() * (hi - lo + 1)) + lo;
}

// --- Chord-symbol spelling for the Reveal chart -----------------------------

function chordSymbol(key: KeyInfo, chord: ChordSpec): string {
  const rootPc = (key.pc + chord.root) % 12;
  // Spell every chord with the key's accidental preference so the chart reads
  // consistently (e.g. all sharps in E major), matching the scale hint.
  const root = tonicName(rootPc, shouldPreferFlat(key.pc));
  return `${root}${chord.suffix}`;
}

/** Which chord is sounding at a given absolute beat position. */
function chordAt(template: Template, beatPos: number): ChordSpec {
  const beatsPerBar = template.beatsPerBar;
  let active = template.chords[0];
  for (const c of template.chords) {
    const start = (c.bar - 1) * beatsPerBar + (c.beat - 1);
    if (beatPos + 1e-6 >= start) active = c;
  }
  return active;
}

// --- Bass generation --------------------------------------------------------

/** Place a pitch class into a bass-register MIDI note (C1..B1 ≈ 24..35). */
function bassMidi(pc: number, octaveBoost = 0): number {
  return 24 + pc + octaveBoost * 12;
}

// Per-feel funk bass skeletons (positions in beats within a bar; deg = semitones
// above the chord root, so 0 = root, 7 = fifth, 10 = ♭7, 12 = octave).
type BassStep = { pos: number; deg: number; dur: number; vel: number };

const FUNK_BASS_SKELETONS: Record<string, BassStep[]> = {
  classic: [
    { pos: 0, deg: 0, dur: 0.5, vel: 0.95 },
    { pos: 0.75, deg: 12, dur: 0.25, vel: 0.6 },
    { pos: 1.5, deg: 0, dur: 0.5, vel: 0.8 },
    { pos: 2, deg: 7, dur: 0.5, vel: 0.75 },
    { pos: 2.75, deg: 0, dur: 0.25, vel: 0.65 },
    { pos: 3.5, deg: 10, dur: 0.5, vel: 0.7 },
  ],
  halftime: [
    { pos: 0, deg: 0, dur: 1.0, vel: 0.95 },
    { pos: 1.5, deg: 12, dur: 0.5, vel: 0.6 },
    { pos: 2, deg: 0, dur: 0.75, vel: 0.8 },
    { pos: 3, deg: 7, dur: 0.5, vel: 0.7 },
  ],
  pushed: [
    { pos: 0, deg: 0, dur: 0.25, vel: 0.95 },
    { pos: 0.5, deg: 12, dur: 0.25, vel: 0.6 },
    { pos: 1, deg: 0, dur: 0.25, vel: 0.8 },
    { pos: 1.75, deg: 7, dur: 0.25, vel: 0.7 },
    { pos: 2.5, deg: 0, dur: 0.25, vel: 0.8 },
    { pos: 3, deg: 10, dur: 0.25, vel: 0.7 },
    { pos: 3.5, deg: 12, dur: 0.25, vel: 0.6 },
    { pos: 3.75, deg: 0, dur: 0.25, vel: 0.7 },
  ],
};

function funkSkeleton(feel: string): BassStep[] {
  return FUNK_BASS_SKELETONS[feel] ?? FUNK_BASS_SKELETONS.classic;
}

function generateFunkBass(
  template: Template,
  key: KeyInfo,
  rng: () => number,
): BassEvent[] {
  const events: BassEvent[] = [];
  const { bars, beatsPerBar } = template;
  const skeleton = funkSkeleton(template.feel);
  for (let bar = 0; bar < bars; bar++) {
    for (const s of skeleton) {
      const beatPos = bar * beatsPerBar + s.pos;
      const chord = chordAt(template, beatPos);
      const rootPc = (key.pc + chord.root) % 12;
      // Occasionally drop the octave/approach note for human feel.
      if (s.deg !== 0 && rng() < 0.12) continue;
      events.push({
        time: beatPos,
        note: midiToNote(bassMidi(rootPc) + s.deg, shouldPreferFlat(rootPc)),
        dur: s.dur,
        vel: s.vel,
      });
    }
  }
  return events;
}

function generateJazzBass(
  template: Template,
  key: KeyInfo,
  rng: () => number,
): BassEvent[] {
  return template.feel === "twofeel"
    ? generateTwoFeelBass(template, key)
    : generateWalkingBass(template, key, rng);
}

/** "Two feel": root on beat 1, fifth on beat 3, as sustained half notes. */
function generateTwoFeelBass(template: Template, key: KeyInfo): BassEvent[] {
  const events: BassEvent[] = [];
  const { bars, beatsPerBar } = template;
  for (let bar = 0; bar < bars; bar++) {
    for (const [beat, deg, vel] of [
      [0, 0, 0.85],
      [2, 7, 0.72],
    ] as const) {
      const beatPos = bar * beatsPerBar + beat;
      const rootPc = (key.pc + chordAt(template, beatPos).root) % 12;
      events.push({
        time: beatPos,
        note: midiToNote(bassMidi(rootPc) + deg, shouldPreferFlat(rootPc)),
        dur: 1.8,
        vel,
      });
    }
  }
  return events;
}

function generateWalkingBass(
  template: Template,
  key: KeyInfo,
  rng: () => number,
): BassEvent[] {
  const events: BassEvent[] = [];
  const { bars, beatsPerBar } = template;
  for (let bar = 0; bar < bars; bar++) {
    for (let beat = 0; beat < beatsPerBar; beat++) {
      const beatPos = bar * beatsPerBar + beat;
      const chord = chordAt(template, beatPos);
      const rootPc = (key.pc + chord.root) % 12;
      const tones = chordIntervals(chord.suffix);
      let deg: number;
      if (beat === 0) {
        deg = 0; // land on the root
      } else if (beat === beatsPerBar - 1) {
        // Chromatic approach to the next bar's root.
        const nextPos = (bar + 1) * beatsPerBar;
        const next = chordAt(template, nextPos % (bars * beatsPerBar));
        const nextRootPc = (key.pc + next.root) % 12;
        const approach = rng() < 0.5 ? 1 : -1;
        deg = ((nextRootPc - rootPc + 12) % 12) + approach;
      } else {
        deg = pick(rng, tones.filter((t) => t !== 0)); // a chord tone
      }
      events.push({
        time: beatPos,
        note: midiToNote(bassMidi(rootPc) + deg, shouldPreferFlat(rootPc)),
        dur: 0.92,
        vel: 0.8,
      });
    }
  }
  return events;
}

// Skeleton-driven bass for the pattern styles (modal, lo-fi, blues, bossa).
// Each step's `deg` is semitones above the current chord's root.
function renderBassSkeleton(
  template: Template,
  key: KeyInfo,
  skeleton: BassStep[],
  rng: () => number,
  dropProb = 0,
): BassEvent[] {
  const events: BassEvent[] = [];
  const { bars, beatsPerBar } = template;
  for (let bar = 0; bar < bars; bar++) {
    for (const s of skeleton) {
      const beatPos = bar * beatsPerBar + s.pos;
      const rootPc = (key.pc + chordAt(template, beatPos).root) % 12;
      if (s.deg !== 0 && dropProb && rng() < dropProb) continue;
      events.push({
        time: beatPos,
        note: midiToNote(bassMidi(rootPc) + s.deg, shouldPreferFlat(rootPc)),
        dur: s.dur,
        vel: s.vel,
      });
    }
  }
  return events;
}

// Open root/fifth vamp — lets the mode breathe.
const MODAL_BASS: BassStep[] = [
  { pos: 0, deg: 0, dur: 1.5, vel: 0.9 },
  { pos: 2, deg: 7, dur: 1.0, vel: 0.75 },
  { pos: 3.5, deg: 12, dur: 0.4, vel: 0.55 },
];
// Laid-back, sparse.
const LOFI_BASS: BassStep[] = [
  { pos: 0, deg: 0, dur: 1.2, vel: 0.85 },
  { pos: 2.5, deg: 7, dur: 0.6, vel: 0.6 },
];
// Classic boogie/shuffle line (root-5-6-♭7 up and back); engine swings the 8ths.
const BLUES_BASS: BassStep[] = [
  { pos: 0, deg: 0, dur: 0.45, vel: 0.85 },
  { pos: 0.5, deg: 7, dur: 0.45, vel: 0.6 },
  { pos: 1, deg: 9, dur: 0.45, vel: 0.75 },
  { pos: 1.5, deg: 10, dur: 0.45, vel: 0.6 },
  { pos: 2, deg: 12, dur: 0.45, vel: 0.75 },
  { pos: 2.5, deg: 10, dur: 0.45, vel: 0.6 },
  { pos: 3, deg: 9, dur: 0.45, vel: 0.7 },
  { pos: 3.5, deg: 7, dur: 0.45, vel: 0.6 },
];
// Bossa "surdo" 2-feel: root on 1 & 3, fifth on the syncopated ands.
const BOSSA_BASS: BassStep[] = [
  { pos: 0, deg: 0, dur: 1.4, vel: 0.85 },
  { pos: 1.5, deg: 7, dur: 0.5, vel: 0.65 },
  { pos: 2, deg: 0, dur: 1.2, vel: 0.78 },
  { pos: 3.5, deg: 7, dur: 0.5, vel: 0.6 },
];

function generateBass(
  template: Template,
  key: KeyInfo,
  rng: () => number,
): BassEvent[] {
  switch (template.style) {
    case "funk":
      return generateFunkBass(template, key, rng);
    case "jazz":
      return generateJazzBass(template, key, rng);
    case "modal":
      return renderBassSkeleton(template, key, MODAL_BASS, rng, 0.1);
    case "lofi":
      return renderBassSkeleton(template, key, LOFI_BASS, rng, 0.08);
    case "blues":
      return renderBassSkeleton(template, key, BLUES_BASS, rng, 0.05);
    case "bossa":
      return renderBassSkeleton(template, key, BOSSA_BASS, rng, 0.05);
  }
}

// --- Comping voicings -------------------------------------------------------

/** Build a rootless-ish voicing centred around C4, ascending. */
function voicing(rootPc: number, suffix: string): string[] {
  const intervals = chordIntervals(suffix);
  // Drop the root for a lighter comp when we have enough tones.
  const tones = intervals.length >= 4 ? intervals.slice(1) : intervals;
  const preferFlat = shouldPreferFlat(rootPc);
  const center = 60; // C4
  const notes = tones.map((iv) => {
    let midi = 48 + rootPc + iv; // start around C3
    while (midi < center - 6) midi += 12;
    while (midi > center + 14) midi -= 12;
    return midi;
  });
  notes.sort((a, b) => a - b);
  return notes.map((m) => midiToNote(m, preferFlat));
}

// Per-feel comping rhythms (positions in beats within a bar).
type CompStep = { pos: number; dur: number; vel: number };

const COMP_RHYTHMS: Record<string, CompStep[]> = {
  // Funk — off-beat Rhodes stabs.
  classic: [
    { pos: 1.5, dur: 0.45, vel: 0.95 },
    { pos: 2.5, dur: 0.45, vel: 0.85 },
    { pos: 3.75, dur: 0.3, vel: 0.9 },
  ],
  halftime: [
    { pos: 2, dur: 0.6, vel: 0.9 },
    { pos: 3.5, dur: 0.4, vel: 0.8 },
  ],
  pushed: [
    { pos: 1.25, dur: 0.3, vel: 0.9 },
    { pos: 1.75, dur: 0.3, vel: 0.8 },
    { pos: 2.75, dur: 0.3, vel: 0.9 },
    { pos: 3.5, dur: 0.3, vel: 0.85 },
  ],
  // Jazz — sustained comping chords.
  walking: [
    { pos: 0, dur: 1.4, vel: 0.8 },
    { pos: 2.5, dur: 1.2, vel: 0.72 },
  ],
  twofeel: [{ pos: 1.5, dur: 2.0, vel: 0.72 }],
  busy: [
    { pos: 0, dur: 0.8, vel: 0.78 },
    { pos: 1.5, dur: 0.8, vel: 0.68 },
    { pos: 3, dur: 0.8, vel: 0.72 },
  ],
  // Modal — open, sustained pads.
  modal: [
    { pos: 0, dur: 1.6, vel: 0.6 },
    { pos: 2, dur: 1.4, vel: 0.55 },
  ],
  // Lo-fi — lazy, held jazzy chords.
  lofi: [
    { pos: 0, dur: 1.8, vel: 0.6 },
    { pos: 2.5, dur: 1.0, vel: 0.5 },
  ],
  // Blues — off-beat piano shuffle stabs (engine swings the "&"s).
  shuffle: [
    { pos: 0.5, dur: 0.3, vel: 0.55 },
    { pos: 1.5, dur: 0.3, vel: 0.6 },
    { pos: 2.5, dur: 0.3, vel: 0.55 },
    { pos: 3.5, dur: 0.3, vel: 0.6 },
  ],
  // Bossa — syncopated nylon-guitar comp.
  bossa: [
    { pos: 0, dur: 0.7, vel: 0.6 },
    { pos: 1.5, dur: 0.7, vel: 0.55 },
    { pos: 2.5, dur: 0.7, vel: 0.55 },
  ],
};

function compRhythm(template: Template): CompStep[] {
  return (
    COMP_RHYTHMS[template.feel] ??
    (template.style === "funk" ? COMP_RHYTHMS.classic : COMP_RHYTHMS.walking)
  );
}

function generateComp(
  template: Template,
  key: KeyInfo,
  rng: () => number,
): KeysEvent[] {
  const events: KeysEvent[] = [];
  const { bars, beatsPerBar } = template;
  const rhythm = compRhythm(template);
  for (let bar = 0; bar < bars; bar++) {
    for (const r of rhythm) {
      if (rng() < 0.06) continue; // occasionally leave a little space
      const beatPos = bar * beatsPerBar + r.pos;
      const chord = chordAt(template, beatPos);
      const rootPc = (key.pc + chord.root) % 12;
      events.push({
        time: beatPos,
        notes: voicing(rootPc, chord.suffix),
        dur: r.dur,
        vel: r.vel,
      });
    }
  }
  return events;
}

// --- Public API -------------------------------------------------------------

export interface BuildOptions {
  style: Style;
  difficulty: Difficulty;
  /** Optional explicit tempo; otherwise picked from the template range. */
  tempo?: number;
  /** Optional seed for reproducibility; otherwise random. */
  seed?: number;
}

export function buildArrangement(opts: BuildOptions): Arrangement {
  const seed = opts.seed ?? Math.floor(Math.random() * 2 ** 31);
  const rng = mulberry32(seed);

  // Pick one of the style/difficulty's variants at random (via the seeded rng,
  // so the whole round is reproducible from the seed).
  const template = getTemplate(opts.style, opts.difficulty, rng);

  // Hidden key: random tonic pitch class, quality fixed by the template so the
  // label matches the actual tonic chord.
  const tonicPc = randInt(rng, 0, 11);
  const key = makeKeyInfo(tonicPc, template.quality);

  const tempo =
    opts.tempo ?? randInt(rng, template.tempoRange[0], template.tempoRange[1]);

  const bass = generateBass(template, key, rng);

  const keys = generateComp(template, key, rng);

  const chart = template.chords.map((c) => ({
    bar: c.bar,
    beat: c.beat,
    beats: c.beats,
    symbol: chordSymbol(key, c),
  }));

  return {
    style: template.style,
    difficulty: template.difficulty,
    variantName: template.name,
    keyLabel: key.label,
    tonic: key.tonic,
    quality: key.quality,
    tempo,
    bars: template.bars,
    beatsPerBar: template.beatsPerBar,
    swing: template.swing ?? 0.5,
    chart,
    scale: scaleNotes(key),
    bass,
    drums: template.drums[0],
    keys,
    drumVariations: template.drums,
  };
}
