// The runtime "arrangement" contract — the structured note data the audio
// engine renders. Templates are authored abstractly (chord roots as semitone
// offsets from the tonic); the builder resolves them into a concrete
// arrangement in the chosen hidden key.

import type { Quality } from "./theory";

export type Style = "funk" | "jazz" | "modal" | "lofi" | "blues" | "bossa";
export type Difficulty = 1 | 2 | 3;

export const STYLE_LABELS: Record<Style, string> = {
  funk: "Funk",
  jazz: "Minimal Jazz",
  modal: "Modal",
  lofi: "Lo-fi",
  blues: "Blues",
  bossa: "Bossa",
};

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  1: "Find the tonic",
  2: "Tonic + quality",
  3: "Find the progression",
};

/** A chord, authored relative to the tonic (root = semitones above tonic). */
export interface ChordSpec {
  bar: number; // 1-indexed
  beat: number; // 1-indexed, within the bar
  beats: number; // duration in beats
  root: number; // semitones above the tonic (0 = tonic)
  /** Chord-symbol suffix, e.g. "m7", "maj7", "7", "9". */
  suffix: string;
}

/** A single bass note in the resolved arrangement. */
export interface BassEvent {
  time: number; // absolute time from loop start, in beats
  note: string; // e.g. "F#1"
  dur: number; // beats
  vel: number; // 0..1
}

/** A keys/comping stab in the resolved arrangement. */
export interface KeysEvent {
  time: number; // beats from loop start
  notes: string[]; // voicing
  dur: number;
  vel: number;
}

/** Drum hits, expressed as beat positions repeated every bar (1..4.99). */
export interface DrumPattern {
  kick: number[];
  snare: number[];
  hats: number[];
}

/** A fully resolved, ready-to-play arrangement in the hidden key. */
export interface Arrangement {
  style: Style;
  difficulty: Difficulty;
  /** Which variant was chosen this round, e.g. "16th Drive". */
  variantName: string;
  keyLabel: string; // hidden until Reveal, e.g. "F# minor"
  tonic: string;
  quality: Quality;
  tempo: number;
  bars: number;
  beatsPerBar: number;
  /**
   * Swing amount applied to eighth-note subdivisions: 0.5 = straight, ~0.6–0.66
   * = shuffle (the off-beat "&" lands late). Warped by the audio engine.
   */
  swing: number;
  /** Chord chart with fully spelled symbols, e.g. "F#m7" — revealed only. */
  chart: { bar: number; beat: number; beats: number; symbol: string }[];
  scale: { label: string; notes: string[] };
  bass: BassEvent[];
  drums: DrumPattern;
  keys: KeysEvent[];
  /** Alternate drum patterns cycled every few loops so it doesn't feel robotic. */
  drumVariations: DrumPattern[];
}
