"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AudioEngine } from "@/lib/audio";
import { buildArrangement } from "@/lib/arrangement";
import {
  DIFFICULTY_LABELS,
  STYLE_LABELS,
  type Arrangement,
  type Difficulty,
  type Style,
} from "@/lib/types";

const STYLES: Style[] = ["modal", "funk", "lofi", "blues", "bossa"];
const LEVELS: Difficulty[] = [1, 2, 3];

export default function BlindGroove() {
  const engineRef = useRef<AudioEngine | null>(null);
  // Screen Wake Lock sentinel (kept in a ref; the OS releases it when the tab
  // is hidden, so we re-acquire on visibilitychange).
  const wakeRef = useRef<WakeLockSentinel | null>(null);

  const [style, setStyle] = useState<Style>("modal");
  const [difficulty, setDifficulty] = useState<Difficulty>(1);
  const [arrangement, setArrangement] = useState<Arrangement | null>(null);
  const [tempo, setTempo] = useState(96);
  const [isPlaying, setIsPlaying] = useState(false);
  const [loopIndex, setLoopIndex] = useState(-1);
  const [revealed, setRevealed] = useState(false);
  const [tally, setTally] = useState({ found: 0, total: 0 });
  const [booting, setBooting] = useState(false);
  const [keepAwake, setKeepAwake] = useState(false);
  // Feature-detected after mount so SSR and first client render match.
  const [wakeSupported, setWakeSupported] = useState(false);

  // Lazily create the engine on the client.
  const getEngine = useCallback(() => {
    if (!engineRef.current) {
      engineRef.current = new AudioEngine();
      engineRef.current.onLoop = (i) => setLoopIndex(i);
    }
    return engineRef.current;
  }, []);

  // Build a fresh round (new hidden key). Reloads the engine if it's ready.
  const newRound = useCallback(
    (opts: { style: Style; difficulty: Difficulty; keepTempo?: boolean }) => {
      const arr = buildArrangement({
        style: opts.style,
        difficulty: opts.difficulty,
        tempo: opts.keepTempo ? tempo : undefined,
      });
      setArrangement(arr);
      setTempo(arr.tempo);
      setRevealed(false);
      setLoopIndex(-1);
      const engine = engineRef.current;
      if (engine && engine.state !== "idle" && engine.state !== "loading") {
        engine.load(arr);
        if (isPlaying) void engine.play();
      }
    },
    [tempo, isPlaying],
  );

  // Initial round on mount (audio not started yet — no sound until Play).
  useEffect(() => {
    setArrangement(buildArrangement({ style: "modal", difficulty: 1 }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (arrangement && loopIndex === -1) setTempo(arrangement.tempo);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [arrangement]);

  useEffect(() => {
    return () => engineRef.current?.dispose();
  }, []);

  // --- Keep screen on (Screen Wake Lock API) --------------------------------
  useEffect(() => {
    setWakeSupported(
      typeof navigator !== "undefined" && "wakeLock" in navigator,
    );
  }, []);

  const acquireWakeLock = useCallback(async () => {
    try {
      wakeRef.current = await navigator.wakeLock.request("screen");
      // The sentinel auto-releases (tab hidden, etc.); clear our ref if so.
      wakeRef.current.addEventListener("release", () => {
        wakeRef.current = null;
      });
      return true;
    } catch {
      return false; // denied / unsupported
    }
  }, []);

  const toggleKeepAwake = useCallback(async () => {
    if (!keepAwake) {
      const ok = await acquireWakeLock();
      setKeepAwake(ok);
    } else {
      try {
        await wakeRef.current?.release();
      } catch {
        /* already released */
      }
      wakeRef.current = null;
      setKeepAwake(false);
    }
  }, [keepAwake, acquireWakeLock]);

  // Re-acquire when the page becomes visible again (the OS releases the lock
  // whenever the tab is hidden), and release the lock on unmount.
  useEffect(() => {
    const onVisible = () => {
      if (
        keepAwake &&
        !wakeRef.current &&
        document.visibilityState === "visible"
      ) {
        void acquireWakeLock();
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [keepAwake, acquireWakeLock]);

  useEffect(() => {
    return () => {
      wakeRef.current?.release().catch(() => {});
    };
  }, []);

  const handlePlay = useCallback(async () => {
    const engine = getEngine();
    if (isPlaying) {
      engine.stop();
      setIsPlaying(false);
      setLoopIndex(-1);
      return;
    }
    setBooting(true);
    try {
      await engine.init();
      if (arrangement) engine.load(arrangement);
      engine.setTempo(tempo);
      await engine.play();
      setIsPlaying(true);
    } finally {
      setBooting(false);
    }
  }, [getEngine, isPlaying, arrangement, tempo]);

  const changeStyle = (s: Style) => {
    setStyle(s);
    newRound({ style: s, difficulty });
  };
  const changeDifficulty = (d: Difficulty) => {
    setDifficulty(d);
    newRound({ style, difficulty: d });
  };
  const changeTempo = (t: number) => {
    setTempo(t);
    engineRef.current?.setTempo(t);
  };

  const assess = (found: boolean) => {
    setTally((prev) => ({
      found: prev.found + (found ? 1 : 0),
      total: prev.total + 1,
    }));
    newRound({ style, difficulty });
  };

  const beatDots = useMemo(() => {
    const n = arrangement ? Math.min(arrangement.bars, 8) : 4;
    return Array.from({ length: n });
  }, [arrangement]);

  const activeDot = isPlaying && loopIndex >= 0 ? loopIndex % beatDots.length : -1;

  return (
    <div className="wrap">
      <header className="brand">
        <h1>Blind Groove</h1>
        <p>A groove in a hidden key. Find it by ear — then reveal.</p>
      </header>

      {/* Controls */}
      <section className="panel">
        <div className="row">
          <p className="label">Style</p>
          <div className="seg seg-styles" role="group" aria-label="Style">
            {STYLES.map((s) => (
              <button
                key={s}
                className={s === style ? "active" : ""}
                onClick={() => changeStyle(s)}
              >
                {STYLE_LABELS[s]}
              </button>
            ))}
          </div>
        </div>

        <div className="row">
          <p className="label">Difficulty</p>
          <div className="seg" role="group" aria-label="Difficulty">
            {LEVELS.map((d) => (
              <button
                key={d}
                className={d === difficulty ? "active" : ""}
                onClick={() => changeDifficulty(d)}
              >
                Level {d}
                <small>{DIFFICULTY_LABELS[d]}</small>
              </button>
            ))}
          </div>
        </div>

        <div className="row">
          <div className="tempo-head">
            <p className="label">Tempo</p>
            <span className="tempo-val">{tempo} BPM</span>
          </div>
          <input
            type="range"
            min={60}
            max={140}
            value={tempo}
            onChange={(e) => changeTempo(Number(e.target.value))}
          />
        </div>

        <div className="row transport">
          <button
            className={`btn btn-play ${isPlaying ? "playing" : ""}`}
            onClick={handlePlay}
            disabled={booting}
          >
            {booting ? "Starting…" : isPlaying ? "◼ Stop" : "▶ Play groove"}
          </button>
          <button
            className="btn btn-ghost"
            onClick={() => newRound({ style, difficulty })}
            title="New hidden key, same style & level"
          >
            ⟳ New
          </button>
        </div>

        <div className="status">
          <span>{isPlaying ? "Looping — jam over it" : "Ready"}</span>
          <div className="dots" aria-hidden>
            {beatDots.map((_, i) => (
              <span key={i} className={`dot ${i === activeDot ? "on" : ""}`} />
            ))}
          </div>
        </div>

        {wakeSupported && (
          <button
            className={`wake-toggle ${keepAwake ? "active" : ""}`}
            onClick={toggleKeepAwake}
            role="switch"
            aria-checked={keepAwake}
            title="Prevent the screen from dimming/sleeping while you jam"
          >
            <span className="wake-switch" aria-hidden>
              <span className="wake-knob" />
            </span>
            {keepAwake ? "Screen stays on" : "Keep screen on"}
          </button>
        )}
      </section>

      {/* Reveal / answer */}
      <section className="panel">
        {!revealed ? (
          <>
            <button className="reveal-btn" onClick={() => setRevealed(true)}>
              👁 Reveal the answer
            </button>
            <p className="hidden-note">
              The key is hidden on purpose. Feel for the tonic first.
            </p>
          </>
        ) : (
          arrangement && (
            <div className="answer">
              <p className="key">{arrangement.keyLabel}</p>
              <p className="sub">
                {STYLE_LABELS[arrangement.style]} · Level {arrangement.difficulty}{" "}
                · {arrangement.tempo} BPM
                <br />
                <span className="variant">“{arrangement.variantName}”</span>
              </p>
              <div className="chart">
                {arrangement.chart.map((c, i) => (
                  <span key={i} className="chip">
                    {c.symbol}
                  </span>
                ))}
              </div>
              <div className="scale">
                <span>
                  Scale to try: <b>{arrangement.scale.label}</b>
                </span>
                <div className="notes">{arrangement.scale.notes.join(" · ")}</div>
              </div>

              <div className="assess">
                <button className="btn" onClick={() => assess(false)}>
                  Missed it
                </button>
                <button
                  className="btn btn-play"
                  onClick={() => assess(true)}
                >
                  I found it →
                </button>
              </div>
            </div>
          )
        )}
        {tally.total > 0 && (
          <p className="tally">
            Found {tally.found} / {tally.total} this session
          </p>
        )}
      </section>

      <footer className="footer">
        Jam on your own instrument — no mic needed.
        <br />
        Ear-first practice · built with Next.js + Tone.js
      </footer>
    </div>
  );
}
