// Curated style templates. Each is authored abstractly in the neutral key of C
// (chord roots as semitone offsets from the tonic) and resolved into a concrete
// arrangement by arrangement.ts. No LLM, no server — fully static and reliable.
//
// Every (style, difficulty) cell has multiple *variants*. buildArrangement picks
// one at random each round, so the same style/level stays fresh. Variants differ
// by chords, tempo, bar count, drum patterns, and "feel" (which selects the bass
// skeleton and comping rhythm — see arrangement.ts).

import type { Quality } from "./theory";
import type { ChordSpec, Difficulty, DrumPattern, Style } from "./types";

/** Rhythmic feel — selects the bass skeleton + comp rhythm in arrangement.ts. */
export type Feel =
  | "classic" // funk: syncopated 16ths + off-beat stabs
  | "halftime" // funk: laid-back, sparse
  | "pushed" // funk: busy, driving
  | "walking" // jazz: walking quarters + Charleston comp
  | "twofeel" // jazz: half-note bass + sparse comp
  | "busy"; // jazz: walking quarters + pushed comp

export interface Template {
  style: Style;
  difficulty: Difficulty;
  /** Short label shown at Reveal, e.g. "16th Drive". */
  name: string;
  feel: Feel;
  quality: Quality; // quality of the tonic — drives the key label + scale hint
  tempoRange: [number, number];
  bars: number;
  beatsPerBar: number;
  chords: ChordSpec[];
  /** Primary drum pattern + variations cycled during playback. */
  drums: DrumPattern[];
}

// Reusable drum patterns (beat positions within a bar; 1 = downbeat). --------

const FUNK_A: DrumPattern = {
  kick: [1, 1.75, 2.5, 3.75],
  snare: [2, 4],
  hats: [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5],
};
const FUNK_B: DrumPattern = {
  kick: [1, 2.5, 3, 4.25],
  snare: [2, 4],
  hats: [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5],
};
const FUNK_FILL: DrumPattern = {
  kick: [1, 3],
  snare: [2, 3.5, 4, 4.5],
  hats: [1, 1.5, 2, 2.5, 3, 3.5],
};
const FUNK_HALFTIME: DrumPattern = {
  // Backbeat on 3 (half-time feel), open, straight 8th hats.
  kick: [1, 2.75],
  snare: [3],
  hats: [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5],
};
const FUNK_PUSH: DrumPattern = {
  // Driving, extra kicks pushing into the backbeats.
  kick: [1, 1.5, 2.5, 3, 3.75],
  snare: [2, 4],
  hats: [1, 1.25, 1.75, 2, 2.5, 3, 3.5, 4, 4.5],
};

const JAZZ_A: DrumPattern = {
  // Light ride/hat swing feel: hats on 2 & 4, sparse kick "feathering".
  kick: [1],
  snare: [2.66, 4.66], // brush-ish comps on the swung "and"
  hats: [2, 4],
};
const JAZZ_B: DrumPattern = {
  kick: [1, 3.66],
  snare: [2, 4],
  hats: [2, 4],
};
const JAZZ_RIDE: DrumPattern = {
  // Busier ride pattern with the swung "and" of 2 and 4.
  kick: [1, 3],
  snare: [2, 4],
  hats: [1, 2, 2.66, 3, 4, 4.66],
};

// --- Templates --------------------------------------------------------------

export const TEMPLATES: Template[] = [
  // FUNK · Level 1 — one-chord minor vamp (find the tonic) -------------------
  {
    style: "funk",
    difficulty: 1,
    name: "Dorian Pocket",
    feel: "classic",
    quality: "minor",
    tempoRange: [88, 104],
    bars: 4,
    beatsPerBar: 4,
    chords: [{ bar: 1, beat: 1, beats: 16, root: 0, suffix: "m7" }],
    drums: [FUNK_A, FUNK_B],
  },
  {
    style: "funk",
    difficulty: 1,
    name: "Deep & Slow",
    feel: "halftime",
    quality: "minor",
    tempoRange: [72, 88],
    bars: 8,
    beatsPerBar: 4,
    chords: [{ bar: 1, beat: 1, beats: 32, root: 0, suffix: "m9" }],
    drums: [FUNK_HALFTIME, FUNK_A],
  },
  {
    style: "funk",
    difficulty: 1,
    name: "16th Drive",
    feel: "pushed",
    quality: "minor",
    tempoRange: [100, 116],
    bars: 4,
    beatsPerBar: 4,
    chords: [{ bar: 1, beat: 1, beats: 16, root: 0, suffix: "m7" }],
    drums: [FUNK_PUSH, FUNK_B],
  },

  // FUNK · Level 2 — establish the minor quality ------------------------------
  {
    style: "funk",
    difficulty: 2,
    name: "i–iv Vamp",
    feel: "classic",
    quality: "minor",
    tempoRange: [92, 108],
    bars: 4,
    beatsPerBar: 4,
    chords: [
      { bar: 1, beat: 1, beats: 8, root: 0, suffix: "m9" },
      { bar: 3, beat: 1, beats: 8, root: 5, suffix: "m9" },
    ],
    drums: [FUNK_A, FUNK_B, FUNK_FILL],
  },
  {
    style: "funk",
    difficulty: 2,
    name: "i–♭VII Groove",
    feel: "halftime",
    quality: "minor",
    tempoRange: [84, 100],
    bars: 4,
    beatsPerBar: 4,
    chords: [
      { bar: 1, beat: 1, beats: 8, root: 0, suffix: "m9" },
      { bar: 3, beat: 1, beats: 8, root: 10, suffix: "9" },
    ],
    drums: [FUNK_HALFTIME, FUNK_A],
  },
  {
    style: "funk",
    difficulty: 2,
    name: "Minor Shuffle",
    feel: "pushed",
    quality: "minor",
    tempoRange: [100, 116],
    bars: 4,
    beatsPerBar: 4,
    chords: [
      { bar: 1, beat: 1, beats: 4, root: 0, suffix: "m7" },
      { bar: 2, beat: 1, beats: 4, root: 5, suffix: "m7" },
      { bar: 3, beat: 1, beats: 4, root: 0, suffix: "m7" },
      { bar: 4, beat: 1, beats: 4, root: 7, suffix: "m7" },
    ],
    drums: [FUNK_PUSH, FUNK_B],
  },

  // FUNK · Level 3 — find the (dominant) progression --------------------------
  {
    style: "funk",
    difficulty: 3,
    name: "♭VII Turnaround",
    feel: "classic",
    quality: "dominant",
    tempoRange: [96, 116],
    bars: 4,
    beatsPerBar: 4,
    chords: [
      { bar: 1, beat: 1, beats: 4, root: 0, suffix: "9" },
      { bar: 2, beat: 1, beats: 4, root: 10, suffix: "9" },
      { bar: 3, beat: 1, beats: 4, root: 5, suffix: "9" },
      { bar: 4, beat: 1, beats: 4, root: 0, suffix: "9" },
    ],
    drums: [FUNK_A, FUNK_B, FUNK_FILL],
  },
  {
    style: "funk",
    difficulty: 3,
    name: "Blues Cadence",
    feel: "pushed",
    quality: "dominant",
    tempoRange: [96, 112],
    bars: 4,
    beatsPerBar: 4,
    chords: [
      { bar: 1, beat: 1, beats: 4, root: 0, suffix: "9" },
      { bar: 2, beat: 1, beats: 4, root: 5, suffix: "9" },
      { bar: 3, beat: 1, beats: 4, root: 0, suffix: "9" },
      { bar: 4, beat: 1, beats: 4, root: 7, suffix: "9" },
    ],
    drums: [FUNK_PUSH, FUNK_B, FUNK_FILL],
  },
  {
    style: "funk",
    difficulty: 3,
    name: "Chromatic Climb",
    feel: "halftime",
    quality: "dominant",
    tempoRange: [90, 106],
    bars: 4,
    beatsPerBar: 4,
    chords: [
      { bar: 1, beat: 1, beats: 4, root: 0, suffix: "9" },
      { bar: 2, beat: 1, beats: 4, root: 3, suffix: "9" },
      { bar: 3, beat: 1, beats: 4, root: 5, suffix: "9" },
      { bar: 4, beat: 1, beats: 4, root: 10, suffix: "9" },
    ],
    drums: [FUNK_HALFTIME, FUNK_A],
  },

  // MINIMAL JAZZ · Level 1 — major modal vamp (find the tonic) ---------------
  {
    style: "jazz",
    difficulty: 1,
    name: "Ionian Rest",
    feel: "walking",
    quality: "major",
    tempoRange: [72, 92],
    bars: 4,
    beatsPerBar: 4,
    chords: [{ bar: 1, beat: 1, beats: 16, root: 0, suffix: "maj7" }],
    drums: [JAZZ_A, JAZZ_B],
  },
  {
    style: "jazz",
    difficulty: 1,
    name: "Ballad Two-Feel",
    feel: "twofeel",
    quality: "major",
    tempoRange: [60, 78],
    bars: 8,
    beatsPerBar: 4,
    chords: [{ bar: 1, beat: 1, beats: 32, root: 0, suffix: "maj9" }],
    drums: [JAZZ_A, JAZZ_B],
  },
  {
    style: "jazz",
    difficulty: 1,
    name: "Bright Swing",
    feel: "busy",
    quality: "major",
    tempoRange: [92, 112],
    bars: 4,
    beatsPerBar: 4,
    chords: [{ bar: 1, beat: 1, beats: 16, root: 0, suffix: "maj7" }],
    drums: [JAZZ_RIDE, JAZZ_B],
  },

  // MINIMAL JAZZ · Level 2 — ii–V–I family -----------------------------------
  {
    style: "jazz",
    difficulty: 2,
    name: "ii–V–I",
    feel: "walking",
    quality: "major",
    tempoRange: [76, 100],
    bars: 4,
    beatsPerBar: 4,
    chords: [
      { bar: 1, beat: 1, beats: 4, root: 2, suffix: "m7" },
      { bar: 2, beat: 1, beats: 4, root: 7, suffix: "7" },
      { bar: 3, beat: 1, beats: 8, root: 0, suffix: "maj7" },
    ],
    drums: [JAZZ_A, JAZZ_B],
  },
  {
    style: "jazz",
    difficulty: 2,
    name: "I–vi–ii–V",
    feel: "twofeel",
    quality: "major",
    tempoRange: [70, 90],
    bars: 4,
    beatsPerBar: 4,
    chords: [
      { bar: 1, beat: 1, beats: 4, root: 0, suffix: "maj7" },
      { bar: 2, beat: 1, beats: 4, root: 9, suffix: "m7" },
      { bar: 3, beat: 1, beats: 4, root: 2, suffix: "m7" },
      { bar: 4, beat: 1, beats: 4, root: 7, suffix: "7" },
    ],
    drums: [JAZZ_A, JAZZ_B],
  },
  {
    style: "jazz",
    difficulty: 2,
    name: "ii–V–I–VI7",
    feel: "busy",
    quality: "major",
    tempoRange: [92, 116],
    bars: 4,
    beatsPerBar: 4,
    chords: [
      { bar: 1, beat: 1, beats: 4, root: 2, suffix: "m7" },
      { bar: 2, beat: 1, beats: 4, root: 7, suffix: "7" },
      { bar: 3, beat: 1, beats: 4, root: 0, suffix: "maj7" },
      { bar: 4, beat: 1, beats: 4, root: 9, suffix: "7" },
    ],
    drums: [JAZZ_RIDE, JAZZ_B],
  },

  // MINIMAL JAZZ · Level 3 — longer turnarounds -------------------------------
  {
    style: "jazz",
    difficulty: 3,
    name: "Secondary ii–Vs",
    feel: "walking",
    quality: "major",
    tempoRange: [84, 108],
    bars: 8,
    beatsPerBar: 4,
    chords: [
      { bar: 1, beat: 1, beats: 4, root: 2, suffix: "m7" }, // Dm7 (ii)
      { bar: 2, beat: 1, beats: 4, root: 7, suffix: "7" }, // G7  (V)
      { bar: 3, beat: 1, beats: 4, root: 4, suffix: "m7" }, // Em7 (iii)
      { bar: 4, beat: 1, beats: 4, root: 9, suffix: "7" }, // A7  (VI7)
      { bar: 5, beat: 1, beats: 4, root: 2, suffix: "m7" }, // Dm7 (ii)
      { bar: 6, beat: 1, beats: 4, root: 7, suffix: "7" }, // G7  (V)
      { bar: 7, beat: 1, beats: 8, root: 0, suffix: "maj7" }, // Cmaj7 (I)
    ],
    drums: [JAZZ_A, JAZZ_B],
  },
  {
    style: "jazz",
    difficulty: 3,
    name: "Rhythm Changes A",
    feel: "twofeel",
    quality: "major",
    tempoRange: [80, 104],
    bars: 8,
    beatsPerBar: 4,
    chords: [
      { bar: 1, beat: 1, beats: 4, root: 0, suffix: "maj7" }, // I
      { bar: 2, beat: 1, beats: 4, root: 9, suffix: "m7" }, // vi
      { bar: 3, beat: 1, beats: 4, root: 2, suffix: "m7" }, // ii
      { bar: 4, beat: 1, beats: 4, root: 7, suffix: "7" }, // V
      { bar: 5, beat: 1, beats: 4, root: 4, suffix: "m7" }, // iii
      { bar: 6, beat: 1, beats: 4, root: 9, suffix: "7" }, // VI7
      { bar: 7, beat: 1, beats: 4, root: 2, suffix: "m7" }, // ii
      { bar: 8, beat: 1, beats: 4, root: 7, suffix: "7" }, // V
    ],
    drums: [JAZZ_A, JAZZ_B],
  },
  {
    style: "jazz",
    difficulty: 3,
    name: "Extended ii–V",
    feel: "busy",
    quality: "major",
    tempoRange: [92, 116],
    bars: 8,
    beatsPerBar: 4,
    chords: [
      { bar: 1, beat: 1, beats: 4, root: 2, suffix: "m7" }, // ii
      { bar: 2, beat: 1, beats: 4, root: 7, suffix: "7" }, // V
      { bar: 3, beat: 1, beats: 4, root: 0, suffix: "maj7" }, // I
      { bar: 4, beat: 1, beats: 4, root: 9, suffix: "7" }, // VI7
      { bar: 5, beat: 1, beats: 4, root: 2, suffix: "m7" }, // ii
      { bar: 6, beat: 1, beats: 4, root: 7, suffix: "7" }, // V
      { bar: 7, beat: 1, beats: 8, root: 0, suffix: "maj7" }, // I
    ],
    drums: [JAZZ_RIDE, JAZZ_B],
  },
];

/**
 * Return one variant for the given style/difficulty, chosen at random. Pass the
 * round's seeded RNG so the choice is reproducible with the rest of the round.
 */
export function getTemplate(
  style: Style,
  difficulty: Difficulty,
  rng: () => number = Math.random,
): Template {
  const matches = TEMPLATES.filter(
    (x) => x.style === style && x.difficulty === difficulty,
  );
  if (matches.length === 0) {
    throw new Error(`No template for ${style} / level ${difficulty}`);
  }
  return matches[Math.floor(rng() * matches.length)];
}
