// Minimal music-theory helpers for Blind Groove.
//
// Everything is built on a "pitch class" (0..11, C=0) plus an octave.
// Note strings look like "F#1" or "Eb4". Templates are authored in the
// neutral key of C and transposed to a randomly chosen hidden key at runtime.

export const NOTE_NAMES_SHARP = [
  "C",
  "C#",
  "D",
  "D#",
  "E",
  "F",
  "F#",
  "G",
  "G#",
  "A",
  "A#",
  "B",
] as const;

// Prefer flats when spelling certain keys, so "F minor" reads naturally.
const NOTE_NAMES_FLAT = [
  "C",
  "Db",
  "D",
  "Eb",
  "E",
  "F",
  "Gb",
  "G",
  "Ab",
  "A",
  "Bb",
  "B",
] as const;

const NAME_TO_PC: Record<string, number> = {
  C: 0,
  "C#": 1,
  Db: 1,
  D: 2,
  "D#": 3,
  Eb: 3,
  E: 4,
  Fb: 4,
  "E#": 5,
  F: 5,
  "F#": 6,
  Gb: 6,
  G: 7,
  "G#": 8,
  Ab: 8,
  A: 9,
  "A#": 10,
  Bb: 10,
  B: 11,
  Cb: 11,
  "B#": 0,
};

export type Quality =
  | "major"
  | "minor"
  | "dominant"
  | "dorian"
  | "phrygian"
  | "lydian"
  | "mixolydian"
  | "blues";

export interface KeyInfo {
  /** Pitch class of the tonic, 0..11. */
  pc: number;
  /** How far (in semitones) the neutral-C template must shift to reach this key. */
  transpose: number;
  quality: Quality;
  /** Human label, e.g. "F# minor". */
  label: string;
  /** Tonic name using an appropriate accidental spelling, e.g. "Bb". */
  tonic: string;
}

/** Parse a note string like "F#1" into { pc, octave }. */
export function parseNote(note: string): { pc: number; octave: number } {
  const match = note.match(/^([A-Ga-g][#b]?)(-?\d+)$/);
  if (!match) {
    throw new Error(`Cannot parse note: ${note}`);
  }
  const [, name, oct] = match;
  const pc = NAME_TO_PC[name[0].toUpperCase() + name.slice(1)];
  if (pc === undefined) {
    throw new Error(`Unknown note name: ${name}`);
  }
  return { pc, octave: parseInt(oct, 10) };
}

/** Convert a note string to an absolute MIDI number (C4 = 60). */
export function noteToMidi(note: string): number {
  const { pc, octave } = parseNote(note);
  return (octave + 1) * 12 + pc;
}

/** Convert a MIDI number back to a note string, preferring sharps or flats. */
export function midiToNote(midi: number, preferFlat = false): string {
  const pc = ((midi % 12) + 12) % 12;
  const octave = Math.floor(midi / 12) - 1;
  const name = preferFlat ? NOTE_NAMES_FLAT[pc] : NOTE_NAMES_SHARP[pc];
  return `${name}${octave}`;
}

/** Transpose a note string by a number of semitones. */
export function transposeNote(
  note: string,
  semitones: number,
  preferFlat = false,
): string {
  return midiToNote(noteToMidi(note) + semitones, preferFlat);
}

// Keys that read more naturally with flats.
const FLAT_TONICS = new Set([1, 3, 5, 6, 8, 10]); // Db, Eb, F, Gb, Ab, Bb

export function shouldPreferFlat(pc: number): boolean {
  return FLAT_TONICS.has(pc);
}

export function tonicName(pc: number, preferFlat = shouldPreferFlat(pc)): string {
  return (preferFlat ? NOTE_NAMES_FLAT : NOTE_NAMES_SHARP)[
    ((pc % 12) + 12) % 12
  ];
}

const QUALITY_LABEL: Record<Quality, string> = {
  major: "major",
  minor: "minor",
  dominant: "dominant",
  dorian: "dorian",
  phrygian: "phrygian",
  lydian: "lydian",
  mixolydian: "mixolydian",
  blues: "blues",
};

export function makeKeyInfo(pc: number, quality: Quality): KeyInfo {
  const wrapped = ((pc % 12) + 12) % 12;
  const preferFlat = shouldPreferFlat(wrapped);
  const tonic = tonicName(wrapped, preferFlat);
  return {
    pc: wrapped,
    transpose: wrapped, // template is in C, so shift == tonic pitch class
    quality,
    label: `${tonic} ${QUALITY_LABEL[quality]}`,
    tonic,
  };
}

// --- Scales, spelled from the tonic, for the Reveal hint --------------------

const SCALE_INTERVALS: Record<Quality, number[]> = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10], // natural minor / aeolian
  dominant: [0, 2, 4, 5, 7, 9, 10], // mixolydian
  dorian: [0, 2, 3, 5, 7, 9, 10],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
  lydian: [0, 2, 4, 6, 7, 9, 11],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
  blues: [0, 3, 5, 6, 7, 10], // minor blues scale
};

const SCALE_LABEL: Record<Quality, string> = {
  major: "major (Ionian)",
  minor: "natural minor (Aeolian)",
  dominant: "Mixolydian",
  dorian: "Dorian",
  phrygian: "Phrygian",
  lydian: "Lydian",
  mixolydian: "Mixolydian",
  blues: "blues scale",
};

export function scaleNotes(key: KeyInfo): { label: string; notes: string[] } {
  const preferFlat = shouldPreferFlat(key.pc);
  const notes = SCALE_INTERVALS[key.quality].map((iv) =>
    tonicName((key.pc + iv) % 12, preferFlat),
  );
  return { label: SCALE_LABEL[key.quality], notes };
}
