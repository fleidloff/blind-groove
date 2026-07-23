# Blind Groove

An **ear-first** jam-track trainer. Blind Groove plays a tight, seamlessly
looping groove in a **randomly chosen, _hidden_ key**. You find your way in by
ear on your own instrument, then hit **Reveal** to check the key, chords, and
scale — and self-assess whether you nailed it.

It's deliberately the opposite of iReal Pro, Rhythm Studio, and
backingtrack.app. Those tools show you the harmony in real time so you never hit
a wrong note. Blind Groove hides it, so you actually train the skill that matters
most on a real bandstand: **hearing where you are and finding your way in.**

> 🔑 **The hidden key is the whole point.** Nothing about the key or chords is
> shown until you ask for it. Any feature that leaks the answer early works
> against the product.

---

## Table of contents

- [How a session works](#how-a-session-works)
- [Features (v1 / MVP)](#features-v1--mvp)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [Project structure](#project-structure)
- [Getting started](#getting-started)
- [Building & deploying to GitHub Pages](#building--deploying-to-github-pages)
- [Future iterations](#future-iterations)
- [Known limitations](#known-limitations)

---

## How a session works

1. **Pick a vibe** — Modal, Funk, Lo-fi, Blues, or Bossa — and a
   **difficulty level**.
2. The app generates and plays a looping groove (drums + bass + comping) in a
   **secret key**. Nothing about the key or chords is shown.
3. You **listen, feel for the tonic**, and jam over it on your own instrument.
4. When ready, hit **Reveal**: the app shows the key, the chord chart, and a
   suggested scale. You self-assess: _found it_ or _missed it_.
5. **Next round** — a new random key, same or new style/level.

**Difficulty progression**

| Level | Goal | What plays |
|-------|------|-----------|
| 1 | Find the tonic | One-chord modal vamp |
| 2 | Tonic + quality (major / minor / dominant) | Two-chord vamp (e.g. i–iv) |
| 3 | Find the progression | A short changes cycle (ii–V–I, funk turnaround) |

---

## Features (v1 / MVP)

- 🔊 **Seamless looping playback** rendered entirely client-side with **Tone.js**:
  synth drum kit, a **sampled bass** (Yamaha TX81Z "LatelyBass"), and an FM
  electric-piano comp. No server, works offline (samples bundled, loaded once).
- 🎼 **Five styles:** Modal, Funk, Lo-fi, Blues, and Bossa. Modal trains hearing
  the *mode* (Dorian / Phrygian / Lydian / Mixolydian), Blues the I–IV–V by ear.
- 🎛️ **Three groove variants per style & level** (45 in total), each with its own
  chords, tempo, feel (bass skeleton + comping rhythm), and drum patterns. A
  variant is **picked at random** each round and its name is shown at Reveal.
- 🎵 **Swing / shuffle timing** — a per-style swing amount warps the off-beats,
  so Blues shuffles properly while straight styles stay straight.
- 🎚️ **Difficulty 1–3** as above.
- 🎲 **Random hidden key** every round, with internal transposition.
- 👁 **Reveal mechanic:** key + fully-spelled chord chart + suggested scale,
  followed by a found-it / missed-it self-assessment and a session tally.
- 🔁 **Pattern variations** cycle each loop pass so the groove breathes instead
  of feeling robotic.
- 🎛️ **Tempo control** and a **New round** button.
- 📱 **Mobile-first UI** — pull it up on a phone and jam anywhere, with a
  **Keep screen on** toggle (Screen Wake Lock API) so the display doesn't sleep
  mid-jam.

No microphone and no pitch detection: you jam on your own (hardware) instrument
and self-assess. Auto-scoring is a planned v2 feature (see below).

---

## Tech stack

- **[Next.js 16](https://nextjs.org/)** (App Router, TypeScript) — exported as a
  **fully static site** (`output: "export"`), so it runs on GitHub Pages with no
  server.
- **[React 19](https://react.dev/)**
- **[Tone.js](https://tonejs.github.io/)** — Web Audio scheduling & synthesis.
- **GitHub Actions** — CI build + deploy to GitHub Pages.

---

## Architecture

The original project brief specified a Vercel API route that calls an LLM at
runtime to generate arrangements. **GitHub Pages can't run server code**, so this
version replaces the runtime LLM with a deterministic, fully-static "arranger":

```
 Curated style templates            Random hidden key            Tone.js engine
 (authored in the key of C)   ──▶   + arrangement builder   ──▶  (synths + loop)
 src/lib/templates.ts               src/lib/arrangement.ts       src/lib/audio.ts
```

- **Templates** (`src/lib/templates.ts`) describe each style/level abstractly in
  the neutral key of C: chord roots as semitone offsets from the tonic, tempo
  range, bar count, and drum patterns/variations.
- **The arrangement builder** (`src/lib/arrangement.ts`) picks a random tonic and
  resolves a template into a concrete `Arrangement`: it generates the bass line
  (per-style: funk syncopation, blues boogie/shuffle, bossa surdo, …), builds
  comping voicings, spells the
  chord chart in the key's accidentals, and computes the reveal scale.
- **The audio engine** (`src/lib/audio.ts`) renders that `Arrangement` as a
  seamless loop with Tone.js, cycling drum variations each pass. Tone is imported
  lazily in the browser so it never touches `window` during the static prerender.

This keeps groove quality reliable, playback instant, and cost zero — and because
the UI only consumes a plain `Arrangement` JSON (`src/lib/types.ts`), an LLM (or
sampled instruments) can be dropped in later without touching the engine.

---

## Project structure

```
bg-no-chords/
├─ .github/workflows/deploy.yml   # CI: build with basePath + deploy to Pages
├─ next.config.mjs                # static export + auto /<repo> basePath
├─ public/.nojekyll               # stops Pages from stripping _next/
└─ src/
   ├─ app/
   │  ├─ layout.tsx               # metadata, viewport
   │  ├─ page.tsx                 # renders <BlindGroove/>
   │  └─ globals.css              # dark, synth-inspired theme
   ├─ components/
   │  └─ BlindGroove.tsx          # the interactive UI (client component)
   └─ lib/
      ├─ types.ts                 # the Arrangement data contract
      ├─ theory.ts                # note math, transposition, scale spelling
      ├─ templates.ts             # curated per-style groove templates
      ├─ arrangement.ts           # template + hidden key -> Arrangement
      └─ audio.ts                 # Tone.js playback engine
```

---

## Getting started

Requires Node 20+.

```bash
npm install
npm run dev          # http://localhost:3000  (no basePath in dev)
```

Audio starts on the first click of **Play** (browsers require a user gesture to
begin audio).

---

## Building & deploying to GitHub Pages

### Build locally

```bash
npm run build        # outputs a static site to ./out
npm run serve        # optional: preview the ./out build locally
```

For a **GitHub Pages build** (adds the `/<repo>` base path so assets resolve
under the project sub-path):

```bash
GITHUB_PAGES=true npm run build          # base path defaults to /blind-groove
GITHUB_PAGES=true REPO_NAME=my-repo npm run build   # or set it explicitly
```

### Deploy via GitHub Actions (included)

This repo ships [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml),
which builds with `GITHUB_PAGES=true` and publishes `./out`.

1. Push this project to your GitHub repo's `main` branch.
2. In **Settings → Pages**, set **Source: _GitHub Actions_**.
3. Push to `main` (or trigger the workflow manually). The site publishes to
   **`https://<your-username>.github.io/<repo>/`**.

> ℹ️ On a project site the app is served from the `/<repo>` sub-path, so
> `next.config.mjs` sets `basePath`/`assetPrefix` when `GITHUB_PAGES=true`. The
> repo name is read automatically from GitHub Actions' `GITHUB_REPOSITORY`, so it
> always matches — no hardcoded name to keep in sync. For a `username.github.io`
> root site or a custom domain, no base path is needed; set `REPO_NAME` to an
> empty prefix or adjust `next.config.mjs`.

---

## Future iterations

**v2 — turn self-assessment into scored feedback**

- 🎤 **Mic input + pitch detection** to auto-check whether you actually found the
  right key/notes, replacing manual self-assessment with real scoring.
- 🔥 **Streaks & session history**, plus **spaced repetition** of the keys you
  struggle with most.
- 📝 **Transcription mode** — hide everything and ask you to write down what you
  heard, then grade it.

**v3 — depth & breadth**

- 🎵 **More styles:** soul/R&B, bossa, lo-fi.
- 🎯 **User-specified key/chords** for targeted practice.
- 🎚️ **Per-instrument mixer** (mute/solo bass, comping, drums).
- 📅 **Daily challenge** with a shared hidden key, and **shareable challenges**
  (a specific groove + hidden key others can attempt).
- 🧠 **Adaptive difficulty** driven by your reveal accuracy.
- 🎼 **Solfège / relative-pitch trainer** mode.

**Technical evolution**

- 🎹 **Sampled instruments** — swap the synths for sampled drums/bass/Rhodes. The
  engine already renders a structured `Arrangement`, so this is a drop-in.
- 🤖 **Re-introduce the LLM arranger** from the original brief. Because the app
  renders a plain `Arrangement` JSON, arrangements could be generated either at
  **build time** (bake a library of LLM-generated grooves into the static site,
  still 100% static-host-friendly) or via a **serverless function** if the app
  moves off GitHub Pages to a platform with a backend (e.g. Vercel). A curated
  drum/bass template library can keep grooves tight while the LLM handles
  harmony and high-level feel.
- 📦 **PWA / offline install** for practicing without a connection.

---

## Known limitations

- **Enharmonic spelling.** Chord/scale spelling uses a single sharp-or-flat
  preference per key, so a few rare keys (e.g. A♭ minor) show enharmonic
  equivalents (B instead of C♭). It's a reveal-time hint, not full
  key-signature notation.
- **Swing feel.** Swing is a per-beat timing warp on the eighth-note grid
  (used for Blues shuffle and Lo-fi); it's a global feel per groove rather than
  per-instrument.
- **`npm audit` advisories** appear in `sharp` (Next's image optimizer). Image
  optimization is disabled here (`images.unoptimized`) for static export, so
  `sharp` is not used at runtime.

---

## Credits

- Bass samples: Yamaha TX81Z "LatelyBass" (preset C15), one sample per semitone
  C2–B5, converted to mp3 and bundled under
  [`public/samples/lately-bass/`](public/samples/lately-bass).

Built with Next.js + Tone.js. Ear-first practice, no mic required. 🎶
