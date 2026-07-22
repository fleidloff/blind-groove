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
  | "busy" // jazz: walking quarters + pushed comp
  | "modal" // modal: open root/fifth vamp + sustained stabs
  | "lofi" // lo-fi: laid-back, dusty, sparse
  | "shuffle" // blues: boogie bass + off-beat shuffle comp
  | "bossa"; // bossa: syncopated root/fifth + clave-ish comp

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
  /** Swing amount (0.5 = straight, ~0.62 = shuffle). Defaults to 0.5. */
  swing?: number;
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

// Modal — soft, open groove, backbeat on 2 & 4.
const MODAL_A: DrumPattern = {
  kick: [1, 2.5, 3.5],
  snare: [2, 4],
  hats: [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5],
};
const MODAL_B: DrumPattern = {
  kick: [1, 3],
  snare: [2, 4],
  hats: [1, 2, 3, 4],
};

// Lo-fi — dusty boom-bap: laid-back kick, soft backbeat, loose hats.
const LOFI_A: DrumPattern = {
  kick: [1, 2.75],
  snare: [2, 4],
  hats: [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5],
};
const LOFI_B: DrumPattern = {
  kick: [1, 3.5],
  snare: [2, 4],
  hats: [1.5, 2.5, 3.5, 4.5],
};

// Blues shuffle — straight-authored; the engine swings the eighths into a
// triplet shuffle. Ride/hat on every eighth, backbeat on 2 & 4.
const BLUES_A: DrumPattern = {
  kick: [1, 3],
  snare: [2, 4],
  hats: [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5],
};
const BLUES_B: DrumPattern = {
  kick: [1, 3, 4.5],
  snare: [2, 4],
  hats: [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5],
};

// Bossa — side-stick clave feel over soft kick; straight (no swing).
const BOSSA_A: DrumPattern = {
  kick: [1, 3],
  snare: [1.5, 2.5, 3.5, 4], // rim-click clave-ish pattern
  hats: [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5],
};
const BOSSA_B: DrumPattern = {
  kick: [1, 3],
  snare: [2, 3.5, 4.5],
  hats: [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5],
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

  // MODAL · Level 1 — single modal vamp (find the tonic + hear the mode) ------
  {
    style: "modal", difficulty: 1, name: "Dorian Vamp", feel: "modal",
    quality: "dorian", tempoRange: [80, 100], bars: 4, beatsPerBar: 4,
    chords: [{ bar: 1, beat: 1, beats: 16, root: 0, suffix: "m7" }],
    drums: [MODAL_A, MODAL_B],
  },
  {
    style: "modal", difficulty: 1, name: "Lydian Float", feel: "modal",
    quality: "lydian", tempoRange: [76, 96], bars: 4, beatsPerBar: 4,
    chords: [{ bar: 1, beat: 1, beats: 16, root: 0, suffix: "maj7" }],
    drums: [MODAL_B, MODAL_A],
  },
  {
    style: "modal", difficulty: 1, name: "Mixolydian Groove", feel: "modal",
    quality: "mixolydian", tempoRange: [84, 104], bars: 4, beatsPerBar: 4,
    chords: [{ bar: 1, beat: 1, beats: 16, root: 0, suffix: "9" }],
    drums: [MODAL_A, MODAL_B],
  },

  // MODAL · Level 2 — the characteristic chord reveals the mode ---------------
  {
    style: "modal", difficulty: 2, name: "Dorian i–IV7", feel: "modal",
    quality: "dorian", tempoRange: [80, 100], bars: 4, beatsPerBar: 4,
    chords: [
      { bar: 1, beat: 1, beats: 8, root: 0, suffix: "m7" }, // i
      { bar: 3, beat: 1, beats: 8, root: 5, suffix: "7" }, // IV7 (nat 6 tell)
    ],
    drums: [MODAL_A, MODAL_B],
  },
  {
    style: "modal", difficulty: 2, name: "Phrygian i–♭II", feel: "modal",
    quality: "phrygian", tempoRange: [76, 96], bars: 4, beatsPerBar: 4,
    chords: [
      { bar: 1, beat: 1, beats: 8, root: 0, suffix: "m7" }, // i
      { bar: 3, beat: 1, beats: 8, root: 1, suffix: "maj7" }, // ♭II (b2 tell)
    ],
    drums: [MODAL_B, MODAL_A],
  },
  {
    style: "modal", difficulty: 2, name: "Mixolydian I–♭VII", feel: "modal",
    quality: "mixolydian", tempoRange: [84, 104], bars: 4, beatsPerBar: 4,
    chords: [
      { bar: 1, beat: 1, beats: 8, root: 0, suffix: "9" }, // I7
      { bar: 3, beat: 1, beats: 8, root: 10, suffix: "maj7" }, // ♭VII (b7 tell)
    ],
    drums: [MODAL_A, MODAL_B],
  },

  // MODAL · Level 3 — longer modal progressions ------------------------------
  {
    style: "modal", difficulty: 3, name: "So What", feel: "modal",
    quality: "dorian", tempoRange: [88, 116], bars: 4, beatsPerBar: 4,
    chords: [
      { bar: 1, beat: 1, beats: 8, root: 0, suffix: "m7" }, // im7
      { bar: 3, beat: 1, beats: 8, root: 1, suffix: "m7" }, // up a half step
    ],
    drums: [MODAL_A, MODAL_B],
  },
  {
    style: "modal", difficulty: 3, name: "Mixolydian Riff", feel: "modal",
    quality: "mixolydian", tempoRange: [88, 108], bars: 4, beatsPerBar: 4,
    chords: [
      { bar: 1, beat: 1, beats: 4, root: 0, suffix: "9" }, // I7
      { bar: 2, beat: 1, beats: 4, root: 10, suffix: "" }, // ♭VII
      { bar: 3, beat: 1, beats: 4, root: 5, suffix: "" }, // IV
      { bar: 4, beat: 1, beats: 4, root: 0, suffix: "9" }, // I7
    ],
    drums: [MODAL_A, MODAL_B],
  },
  {
    style: "modal", difficulty: 3, name: "Lydian Suspense", feel: "modal",
    quality: "lydian", tempoRange: [80, 100], bars: 4, beatsPerBar: 4,
    chords: [
      { bar: 1, beat: 1, beats: 8, root: 0, suffix: "maj7" }, // Imaj7
      { bar: 3, beat: 1, beats: 8, root: 2, suffix: "7" }, // II7 (#4 tell)
    ],
    drums: [MODAL_B, MODAL_A],
  },

  // LO-FI · Level 1 — single hazy chord (find the tonic) ---------------------
  {
    style: "lofi", difficulty: 1, name: "Dusty Rhodes", feel: "lofi",
    quality: "minor", tempoRange: [68, 84], bars: 4, beatsPerBar: 4, swing: 0.56,
    chords: [{ bar: 1, beat: 1, beats: 16, root: 0, suffix: "m9" }],
    drums: [LOFI_A, LOFI_B],
  },
  {
    style: "lofi", difficulty: 1, name: "Faded Major", feel: "lofi",
    quality: "major", tempoRange: [66, 82], bars: 4, beatsPerBar: 4, swing: 0.56,
    chords: [{ bar: 1, beat: 1, beats: 16, root: 0, suffix: "maj9" }],
    drums: [LOFI_B, LOFI_A],
  },
  {
    style: "lofi", difficulty: 1, name: "Midnight Minor", feel: "lofi",
    quality: "minor", tempoRange: [60, 74], bars: 8, beatsPerBar: 4, swing: 0.56,
    chords: [{ bar: 1, beat: 1, beats: 32, root: 0, suffix: "m7" }],
    drums: [LOFI_A, LOFI_B],
  },

  // LO-FI · Level 2 — two-chord loops ----------------------------------------
  {
    style: "lofi", difficulty: 2, name: "i–iv Haze", feel: "lofi",
    quality: "minor", tempoRange: [68, 84], bars: 4, beatsPerBar: 4, swing: 0.56,
    chords: [
      { bar: 1, beat: 1, beats: 8, root: 0, suffix: "m9" },
      { bar: 3, beat: 1, beats: 8, root: 5, suffix: "m9" },
    ],
    drums: [LOFI_A, LOFI_B],
  },
  {
    style: "lofi", difficulty: 2, name: "I–vi Drift", feel: "lofi",
    quality: "major", tempoRange: [66, 82], bars: 4, beatsPerBar: 4, swing: 0.56,
    chords: [
      { bar: 1, beat: 1, beats: 8, root: 0, suffix: "maj9" },
      { bar: 3, beat: 1, beats: 8, root: 9, suffix: "m9" },
    ],
    drums: [LOFI_B, LOFI_A],
  },
  {
    style: "lofi", difficulty: 2, name: "ii–V Loop", feel: "lofi",
    quality: "major", tempoRange: [70, 86], bars: 4, beatsPerBar: 4, swing: 0.56,
    chords: [
      { bar: 1, beat: 1, beats: 8, root: 2, suffix: "m9" },
      { bar: 3, beat: 1, beats: 8, root: 7, suffix: "9" },
    ],
    drums: [LOFI_A, LOFI_B],
  },

  // LO-FI · Level 3 — ii–V–I studies -----------------------------------------
  {
    style: "lofi", difficulty: 3, name: "ii–V–I Study", feel: "lofi",
    quality: "major", tempoRange: [70, 88], bars: 4, beatsPerBar: 4, swing: 0.56,
    chords: [
      { bar: 1, beat: 1, beats: 4, root: 2, suffix: "m9" },
      { bar: 2, beat: 1, beats: 4, root: 7, suffix: "9" },
      { bar: 3, beat: 1, beats: 8, root: 0, suffix: "maj9" },
    ],
    drums: [LOFI_A, LOFI_B],
  },
  {
    style: "lofi", difficulty: 3, name: "Minor Cycle", feel: "lofi",
    quality: "minor", tempoRange: [66, 84], bars: 4, beatsPerBar: 4, swing: 0.56,
    chords: [
      { bar: 1, beat: 1, beats: 4, root: 2, suffix: "m7b5" },
      { bar: 2, beat: 1, beats: 4, root: 7, suffix: "7" },
      { bar: 3, beat: 1, beats: 8, root: 0, suffix: "m9" },
    ],
    drums: [LOFI_B, LOFI_A],
  },
  {
    style: "lofi", difficulty: 3, name: "Turnaround Tape", feel: "lofi",
    quality: "major", tempoRange: [72, 90], bars: 4, beatsPerBar: 4, swing: 0.56,
    chords: [
      { bar: 1, beat: 1, beats: 4, root: 0, suffix: "maj9" },
      { bar: 2, beat: 1, beats: 4, root: 9, suffix: "m9" },
      { bar: 3, beat: 1, beats: 4, root: 2, suffix: "m9" },
      { bar: 4, beat: 1, beats: 4, root: 7, suffix: "9" },
    ],
    drums: [LOFI_A, LOFI_B],
  },

  // BLUES (shuffle) · Level 1 — single dominant vamp (find the tonic) --------
  {
    style: "blues", difficulty: 1, name: "One-Chord Shuffle", feel: "shuffle",
    quality: "blues", tempoRange: [88, 112], bars: 4, beatsPerBar: 4, swing: 0.62,
    chords: [{ bar: 1, beat: 1, beats: 16, root: 0, suffix: "9" }],
    drums: [BLUES_A, BLUES_B],
  },
  {
    style: "blues", difficulty: 1, name: "Slow Blues", feel: "shuffle",
    quality: "blues", tempoRange: [66, 84], bars: 4, beatsPerBar: 4, swing: 0.62,
    chords: [{ bar: 1, beat: 1, beats: 16, root: 0, suffix: "7" }],
    drums: [BLUES_B, BLUES_A],
  },
  {
    style: "blues", difficulty: 1, name: "Jump Shuffle", feel: "shuffle",
    quality: "blues", tempoRange: [104, 126], bars: 4, beatsPerBar: 4, swing: 0.6,
    chords: [{ bar: 1, beat: 1, beats: 16, root: 0, suffix: "9" }],
    drums: [BLUES_A, BLUES_B],
  },

  // BLUES · Level 2 — I7 to IV7 ----------------------------------------------
  {
    style: "blues", difficulty: 2, name: "I–IV Shuffle", feel: "shuffle",
    quality: "blues", tempoRange: [88, 110], bars: 4, beatsPerBar: 4, swing: 0.62,
    chords: [
      { bar: 1, beat: 1, beats: 8, root: 0, suffix: "9" }, // I7
      { bar: 3, beat: 1, beats: 8, root: 5, suffix: "9" }, // IV7
    ],
    drums: [BLUES_A, BLUES_B],
  },
  {
    style: "blues", difficulty: 2, name: "Quick Change", feel: "shuffle",
    quality: "blues", tempoRange: [92, 116], bars: 4, beatsPerBar: 4, swing: 0.62,
    chords: [
      { bar: 1, beat: 1, beats: 4, root: 0, suffix: "9" }, // I7
      { bar: 2, beat: 1, beats: 4, root: 5, suffix: "9" }, // IV7
      { bar: 3, beat: 1, beats: 8, root: 0, suffix: "9" }, // I7
    ],
    drums: [BLUES_A, BLUES_B],
  },
  {
    style: "blues", difficulty: 2, name: "Minor Blues", feel: "shuffle",
    quality: "blues", tempoRange: [72, 92], bars: 4, beatsPerBar: 4, swing: 0.62,
    chords: [
      { bar: 1, beat: 1, beats: 8, root: 0, suffix: "m7" }, // im7
      { bar: 3, beat: 1, beats: 8, root: 5, suffix: "m7" }, // ivm7
    ],
    drums: [BLUES_B, BLUES_A],
  },

  // BLUES · Level 3 — full forms ---------------------------------------------
  {
    style: "blues", difficulty: 3, name: "12-Bar Blues", feel: "shuffle",
    quality: "blues", tempoRange: [88, 112], bars: 12, beatsPerBar: 4, swing: 0.62,
    chords: [
      { bar: 1, beat: 1, beats: 16, root: 0, suffix: "9" }, // I  (bars 1-4)
      { bar: 5, beat: 1, beats: 8, root: 5, suffix: "9" }, // IV (bars 5-6)
      { bar: 7, beat: 1, beats: 8, root: 0, suffix: "9" }, // I  (bars 7-8)
      { bar: 9, beat: 1, beats: 4, root: 7, suffix: "9" }, // V
      { bar: 10, beat: 1, beats: 4, root: 5, suffix: "9" }, // IV
      { bar: 11, beat: 1, beats: 4, root: 0, suffix: "9" }, // I
      { bar: 12, beat: 1, beats: 4, root: 7, suffix: "9" }, // V (turnaround)
    ],
    drums: [BLUES_A, BLUES_B],
  },
  {
    style: "blues", difficulty: 3, name: "Quick-Change 12", feel: "shuffle",
    quality: "blues", tempoRange: [96, 118], bars: 12, beatsPerBar: 4, swing: 0.62,
    chords: [
      { bar: 1, beat: 1, beats: 4, root: 0, suffix: "9" }, // I
      { bar: 2, beat: 1, beats: 4, root: 5, suffix: "9" }, // IV (quick change)
      { bar: 3, beat: 1, beats: 8, root: 0, suffix: "9" }, // I  (bars 3-4)
      { bar: 5, beat: 1, beats: 8, root: 5, suffix: "9" }, // IV (bars 5-6)
      { bar: 7, beat: 1, beats: 8, root: 0, suffix: "9" }, // I  (bars 7-8)
      { bar: 9, beat: 1, beats: 4, root: 7, suffix: "9" }, // V
      { bar: 10, beat: 1, beats: 4, root: 5, suffix: "9" }, // IV
      { bar: 11, beat: 1, beats: 4, root: 0, suffix: "9" }, // I
      { bar: 12, beat: 1, beats: 4, root: 7, suffix: "9" }, // V
    ],
    drums: [BLUES_A, BLUES_B],
  },
  {
    style: "blues", difficulty: 3, name: "8-Bar Blues", feel: "shuffle",
    quality: "blues", tempoRange: [80, 104], bars: 8, beatsPerBar: 4, swing: 0.62,
    chords: [
      { bar: 1, beat: 1, beats: 4, root: 0, suffix: "9" }, // I
      { bar: 2, beat: 1, beats: 4, root: 7, suffix: "9" }, // V
      { bar: 3, beat: 1, beats: 8, root: 5, suffix: "9" }, // IV (bars 3-4)
      { bar: 5, beat: 1, beats: 4, root: 0, suffix: "9" }, // I
      { bar: 6, beat: 1, beats: 4, root: 7, suffix: "9" }, // V
      { bar: 7, beat: 1, beats: 4, root: 0, suffix: "9" }, // I
      { bar: 8, beat: 1, beats: 4, root: 7, suffix: "9" }, // V
    ],
    drums: [BLUES_B, BLUES_A],
  },

  // BOSSA · Level 1 — single vamp (find the tonic) ---------------------------
  {
    style: "bossa", difficulty: 1, name: "Ipanema Maj7", feel: "bossa",
    quality: "major", tempoRange: [116, 136], bars: 4, beatsPerBar: 4,
    chords: [{ bar: 1, beat: 1, beats: 16, root: 0, suffix: "maj7" }],
    drums: [BOSSA_A, BOSSA_B],
  },
  {
    style: "bossa", difficulty: 1, name: "Corcovado Minor", feel: "bossa",
    quality: "minor", tempoRange: [112, 132], bars: 4, beatsPerBar: 4,
    chords: [{ bar: 1, beat: 1, beats: 16, root: 0, suffix: "m7" }],
    drums: [BOSSA_B, BOSSA_A],
  },
  {
    style: "bossa", difficulty: 1, name: "Sixth Sway", feel: "bossa",
    quality: "major", tempoRange: [110, 128], bars: 8, beatsPerBar: 4,
    chords: [{ bar: 1, beat: 1, beats: 32, root: 0, suffix: "maj7" }],
    drums: [BOSSA_A, BOSSA_B],
  },

  // BOSSA · Level 2 — ii–V–I --------------------------------------------------
  {
    style: "bossa", difficulty: 2, name: "ii–V–I Bossa", feel: "bossa",
    quality: "major", tempoRange: [116, 136], bars: 4, beatsPerBar: 4,
    chords: [
      { bar: 1, beat: 1, beats: 4, root: 2, suffix: "m7" },
      { bar: 2, beat: 1, beats: 4, root: 7, suffix: "7" },
      { bar: 3, beat: 1, beats: 8, root: 0, suffix: "maj7" },
    ],
    drums: [BOSSA_A, BOSSA_B],
  },
  {
    style: "bossa", difficulty: 2, name: "Minor ii–V–i", feel: "bossa",
    quality: "minor", tempoRange: [112, 132], bars: 4, beatsPerBar: 4,
    chords: [
      { bar: 1, beat: 1, beats: 4, root: 2, suffix: "m7b5" },
      { bar: 2, beat: 1, beats: 4, root: 7, suffix: "7" },
      { bar: 3, beat: 1, beats: 8, root: 0, suffix: "m7" },
    ],
    drums: [BOSSA_B, BOSSA_A],
  },
  {
    style: "bossa", difficulty: 2, name: "Jobim Turn", feel: "bossa",
    quality: "major", tempoRange: [118, 138], bars: 4, beatsPerBar: 4,
    chords: [
      { bar: 1, beat: 1, beats: 4, root: 0, suffix: "maj7" }, // I
      { bar: 2, beat: 1, beats: 4, root: 9, suffix: "7" }, // VI7
      { bar: 3, beat: 1, beats: 4, root: 2, suffix: "m7" }, // ii
      { bar: 4, beat: 1, beats: 4, root: 7, suffix: "7" }, // V
    ],
    drums: [BOSSA_A, BOSSA_B],
  },

  // BOSSA · Level 3 — longer turnarounds -------------------------------------
  {
    style: "bossa", difficulty: 3, name: "Wave Changes", feel: "bossa",
    quality: "major", tempoRange: [116, 136], bars: 8, beatsPerBar: 4,
    chords: [
      { bar: 1, beat: 1, beats: 4, root: 0, suffix: "maj7" }, // I
      { bar: 2, beat: 1, beats: 4, root: 9, suffix: "7" }, // VI7
      { bar: 3, beat: 1, beats: 4, root: 2, suffix: "m7" }, // ii
      { bar: 4, beat: 1, beats: 4, root: 7, suffix: "7" }, // V
      { bar: 5, beat: 1, beats: 4, root: 4, suffix: "m7" }, // iii
      { bar: 6, beat: 1, beats: 4, root: 9, suffix: "7" }, // VI7
      { bar: 7, beat: 1, beats: 4, root: 2, suffix: "m7" }, // ii
      { bar: 8, beat: 1, beats: 4, root: 7, suffix: "7" }, // V
    ],
    drums: [BOSSA_A, BOSSA_B],
  },
  {
    style: "bossa", difficulty: 3, name: "Minor Descent", feel: "bossa",
    quality: "minor", tempoRange: [110, 130], bars: 4, beatsPerBar: 4,
    chords: [
      { bar: 1, beat: 1, beats: 4, root: 0, suffix: "m7" }, // i
      { bar: 2, beat: 1, beats: 4, root: 5, suffix: "m7" }, // iv
      { bar: 3, beat: 1, beats: 4, root: 7, suffix: "7" }, // V
      { bar: 4, beat: 1, beats: 4, root: 0, suffix: "m7" }, // i
    ],
    drums: [BOSSA_B, BOSSA_A],
  },
  {
    style: "bossa", difficulty: 3, name: "Sway Turnaround", feel: "bossa",
    quality: "major", tempoRange: [116, 136], bars: 8, beatsPerBar: 4,
    chords: [
      { bar: 1, beat: 1, beats: 8, root: 0, suffix: "maj7" }, // I
      { bar: 3, beat: 1, beats: 8, root: 2, suffix: "7" }, // II7
      { bar: 5, beat: 1, beats: 4, root: 2, suffix: "m7" }, // ii
      { bar: 6, beat: 1, beats: 4, root: 7, suffix: "7" }, // V
      { bar: 7, beat: 1, beats: 8, root: 0, suffix: "maj7" }, // I
    ],
    drums: [BOSSA_A, BOSSA_B],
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
