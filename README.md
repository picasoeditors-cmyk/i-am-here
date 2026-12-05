# I AM HERE

**Some people never really leave.**

I AM HERE is a prototype of a digital memory and legacy platform built around a **Limbic System Simulator**. Families gather the memories of someone they love: stories, photographs, the words that described them, and the people who remember them. With every memory, a presence made of light gathers itself out of drifting dust and its heart begins to beat.

It is not a chatbot. The simulator weighs the emotional content of each shared memory (joy, warmth, longing, sorrow, calm) and the whole interface breathes with that: heart rate, colour, how present they feel.

> **This is a presentation prototype.** Every person, memory and recording in the demo is fictional. No AI model is connected and no audio is generated. Nothing is uploaded: all data lives only in your browser's `localStorage`.

---

## Quick start

Requirements: **Node.js 20.9+** (developed on Node 26) and npm.

```bash
npm install
npm run dev          # http://localhost:3000
```

| Script              | What it does                                                                  |
| ------------------- | ----------------------------------------------------------------------------- |
| `npm run dev`       | Development server                                                            |
| `npm run build`     | Production build                                                              |
| `npm run start`     | Serve the production build                                                    |
| `npm run lint`      | ESLint                                                                        |
| `npm run typecheck` | Generates Next.js route types, then `tsc --noEmit`                            |
| `npm run verify`    | Privacy, honesty, Limbic-simulator and no-voice-over checks (`scripts/verify.mts`) |

There are no environment variables or API keys. See [`.env.example`](.env.example).

### Five minutes with it

1. **`/`**: scroll slowly. A figure gathers from dust, frosted glass clears, memories drift into a heart until it beats.
2. **`/begin`**: bring someone back. Answer one quiet question at a time and watch the heart gather and quicken. Add a photograph and see it re-form as particles. At the end, hold to breathe.
3. **`/app`**: their archive. The presence and its heart beat according to what has been shared.
4. **`/app/conversations`**: ask *"What made her laugh?"*, then *"Are you really my mother?"*. The limbic heart reacts to the emotional weight of each answer.
5. **`/app/people`**: invite someone and open their link. Seal a memory as **private** and see that the family never sees it.
6. **Settings → Reset demo** restores the fictional data at any time.

---

## The experience

### Landing (`/`): almost no words

| Scene                 | What happens                                                                                                              |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| **Prologue**          | A translucent figure, woven from ~30,000 particles sampled from the artwork, gathers out of dust. A gold pulse rolls through it. |
| **Absence**           | A hand behind frosted glass. As you scroll, the glass clears. *You still reach for them. Sometimes, they reach back.*    |
| **Every memory, a heartbeat** | Eight memories drift in from the dark. A grey, still heart takes each one in, begins to beat, and takes on their colour. |
| **Limbic System Simulator** | A live emotional signature of the demo life, and a particle landscape where each peak is a memory and its height is that memory's emotional weight. |
| **Ask**               | Three questions. The heart answers first (its rate and colour change), then the sourced words appear.                     |
| **Promises → I am here** | Three promises, then the hand again, clear this time.                                                                  |

### `/begin`: the gathering

Seven quiet questions: who, when, a few words, one memory, a photograph, who else remembers, consent. Each answer adds presence:

- The particle heart starts as scattered grey dust at 0 bpm and gathers with every step.
- While you type a memory, the **Limbic System Simulator reads it live**. Joy turns the heart rose, warmth turns it gold, and sorrow and longing turn it silver-blue. Its rate changes with it.
- A photograph is downscaled in the browser and re-formed as a particle portrait that becomes clearer with each step. It is never uploaded.
- The last step is to **hold to breathe**. A keyboard press works too, and reduced motion completes it instantly. The heart reaches full strength, their name resolves out of blur, and the archive is created.

### Product (`/app`)

| Route                 | Features                                                                                                          |
| --------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `/app`                | Living presence (their particle portrait, or a particle heart) with live bpm and presence %; emotional signature; life landscape; stats; recent memories; privacy and consent overview |
| `/app/memories`       | Full CRUD, search, category filter, sort, detail view, local-only attachment preview                              |
| `/app/people`         | Contributors (shared counts only), expiring invitation links, copy/open/revoke/remove                             |
| `/app/conversations`  | Memory companion with sources, "documented" badges and labelled interpretation. A **limbic response** heart reacts to each answer |
| `/app/voice`          | Consent-gated recordings with **silent playback**: the transcript is revealed at speaking pace. No audio, no voice imitation |
| `/app/privacy`        | Where data lives, who can see what, consent history, privacy self-test, export (shared only), delete, reset      |
| `/app/settings`       | Memorial profile, companion on/off, motion preference, demo reset                                                 |
| `/contribute/?t=…`    | Contributor flow: write, choose **private** or **shared**, review; promote, withdraw consent, delete              |

`/app/create` redirects to `/begin`.

---

## What works vs. what is simulated

| Works for real (in the browser)                                                     | Simulated / not implemented                                                    |
| ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| WebGL particle presence, heart and terrain (three.js, custom shaders), scroll choreography | **No AI model.** The companion is deterministic retrieval (`lib/companion/engine.ts`) |
| Limbic System Simulator: a lexicon-based affect model driving heart rate, colour and presence | **It does not feel.** It scores words; it has no emotions or consciousness |
| Memory CRUD, search, filter, persistence (localStorage, cross-tab sync)             | **No server, accounts or authentication.** Invitation tokens are not secrets   |
| Invitations, expiry, revoke, private vs shared separation (enforced and tested)     | **No uploads.** Photos are downscaled locally; files are previewed with object URLs |
| Consent records, withdrawal, deletion, export of shared data                        | **No encryption.** localStorage is plain text on this device                   |
| Companion answers with sources, honest unknowns, identity disclosure                | **No audio at all.** No text-to-speech, no voice cloning                       |

Each companion answer is labelled: *"AI memorial demo — responses are simulated using fictional sample memories."*

---

## The Limbic System Simulator: what it is, honestly

`lib/limbic/simulator.ts` is a small, deterministic model with no runtime imports:

- **`readAffect(text, tags)`** matches words and themes against an affect lexicon. It returns normalised joy, warmth, longing, sorrow and calm, plus an *intensity* (how much emotional language there is).
- **`blendAffects`** gives the emotional signature of a life, or of the memories behind one answer.
- **`heartRate`** is 0 bpm when there is nothing to remember. Joy and sorrow quicken it, calm slows it.
- **`vitalityFor`** measures presence, which grows with the number of memories and of people who remember.
- **`affectColor`**: rose for joy, gold for warmth, silver-blue for sorrow and longing, fading to ash when quiet.

Wherever it appears, the interface carries one line: **"A simulation of emotional weight. It does not feel. It is not them."** The simulator only ever sees shared memories. Private capsules never reach it.

## Ethical design rules

1. **The companion is never the person.** *"Are you really my mother?"* is always answered exactly:
   > No. I'm an AI memorial companion built from memories people chose to share. I am not your mother, but I can help you revisit the stories she left behind.
2. **No claims of consciousness or feeling,** from the companion or the simulator.
3. **No invented memories.** Every point is quoted from a shared memory with its source. Unknowns get *"I don't have a shared memory about that, so I won't guess."*
4. **No voice-overs and no voice imitation.** Recordings are silent transcripts, shown only when authorised.
5. **Consent first.** Owners confirm their rights. Contributors choose private or shared, and can withdraw and delete.
6. **No covert collection.** There is no ingestion of browsing history, private messages or anyone else's files.
7. **No unbuilt security claims.**
8. **Emotion without manipulation.** The design is meant to move people, but it uses no countdowns, no upsells, and no promise that someone is literally back.

### Deliberately not built

Earlier briefs asked for an AI that *genuinely feels*, that *believes it is the person*, that ingests *search history and other people's messages*, and that *clones voices*. None of these were built. The Limbic System Simulator delivers the emotional, living quality through the design while staying truthful: it models the emotional weight of memories, not a mind.

---

## Privacy architecture

```
┌──────────────────────────── Browser (localStorage) ────────────────────────────┐
│  iah.v1.shared-archive                     iah.v1.private-vault                 │
│  memorials (+ local portrait), memories,   PrivateCapsule[] keyed by token      │
│  invitations, recordings, conversations,   Read API: readCapsulesForToken(t)    │
│  consent log, settings                     (no "list all" function exists)      │
│        ▲                                              ▲                         │
│  Dashboard, library, people, companion,    Contributor page /contribute/?t=…     │
│  Limbic System Simulator                   (only for that token)                │
└─────────────────────────────────────────────────────────────────────────────────┘
```

- **Separate stores and separate types**: `SharedMemory` and `PrivateCapsule`.
- **Token-scoped vault reads only.** Sealing leaves no trace on the invitation record.
- **The companion engine and the simulator have no runtime imports.** They see only what they are handed.
- **Import boundary.** `npm run verify` fails if any module outside a 4-file allowlist imports the vault.
- **Portraits** are downscaled in the browser to about 10 KB and stored with the memorial in localStorage. They are never sent anywhere.
- **Self-test.** `/app/privacy` seals a canary capsule and proves it never reaches the archive, dashboard, companion or invitation status.

**Limits:** localStorage is not a security boundary. Anyone using this browser profile can read both stores. Nothing is encrypted, and invitation links are not authenticated. Do not enter real personal information.

---

## Project structure

```
app/
  page.tsx                     Landing: Prologue, Absence, Gathering, Limbic, Ask, Return
  begin/page.tsx               The gathering ritual (creates a memorial)
  app/                         Product UI (layout = AppShell)
  contribute/page.tsx          Contributor experience (noindex; token in ?t=)
components/
  living/                      three.js stage, ParticlePresence, ParticleHeart, EmotionTerrain, useLimbic
  landing/living.tsx           Landing scenes
  dashboard/ memories/ contributors/ conversations/ shared/
lib/
  limbic/simulator.ts          Limbic System Simulator (affect model)
  companion/engine.ts          Source-grounded companion (no AI model)
  memory-service/ privacy/ invitation-service/ demo-data/ utilities/
public/images/                 Artwork supplied for the site (presence, reach, spine, photographs)
scripts/verify.mts             Automated promise checks
```

**Stack:** Next.js 16 (App Router, Cache Components), React 19, TypeScript, Tailwind CSS v4, Framer Motion, three.js (custom GLSL point shaders), Lucide.

**Look:** near-black ink, smoke and frosted glass, warm gold light. Playfair Display italic for the few words; Inter and monospace for the instrument readouts.

### Motion and performance

- Each 3D scene pauses when it is off-screen or the tab is hidden. Device pixel ratio is capped at 1.75, and there are fewer particles on small screens.
- **Reduced motion** (system setting, or Settings → Motion) renders single still frames, with no heartbeat animation and no hold timer.
- Without WebGL, the scenes fall back to a static image or a soft glow.

---

## Testing

```bash
npm run lint
npm run typecheck
npm run verify
npm run build
```

`npm run verify` covers four areas:

- **Privacy boundary:** only allowlisted modules import the vault.
- **Companion honesty:** the exact identity answer, no invention, verbatim sourced points, no first-person speech as the deceased, and withdrawn memories become unretrievable.
- **Limbic simulator:** no imports, joy and sorrow read correctly, deterministic, values stay between 0 and 1, silent at 0 memories, presence grows, and the disclosure appears on every surface.
- **No voice-overs:** nothing uses speech synthesis or plays audio.

Manual browser testing covered:
- every landing scene
- the full `/begin` ritual, including the photo and the hold
- the overview presence
- the limbic response in conversations
- silent voice playback
- memory CRUD and the private-contribution cycle

## Known limitations

- Single device, single browser, no sync or roles.
- The affect lexicon is small and English-only. It reads words, not meaning, so irony and negation ("not happy") fool it.
- The companion matches keywords, themes, eras and decades. It does not understand paraphrase.
- 3D scenes need WebGL. Older phones may run them slowly.
- The supplied artwork in `public/images` must be cleared for use before any public launch.

## Production roadmap

1. Accounts and roles, with server-side authorisation on every read.
2. Server-enforced private capsules with audited encryption at rest.
3. Consent-gated media uploads with scanning, EXIF stripping and signed URLs.
4. A language model for phrasing only, constrained to retrieved shared memories, with the same honesty tests.
5. A richer affect model (validated, multilingual, negation-aware), still labelled as a simulation.
6. Estate tooling: legacy contacts, takedown requests, audit logs.
7. An accessibility audit, localisation, and full archive export.

---

## Hosting on GitHub Pages

The whole app runs in the browser (everything is kept in `localStorage`), so it
is exported as static files (`output: "export"` in `next.config.ts`) and needs no server.

`.github/workflows/deploy.yml` runs lint, typecheck, `npm run verify` and the
build on every push to `main`, then publishes `out/` with GitHub Pages at
`https://<your-username>.github.io/<repo>/`. The repository name becomes the
base path through `NEXT_PUBLIC_BASE_PATH`.

One-time setup: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
(Pages on a free account needs a public repository.)

To try the exported site locally:

```bash
NEXT_PUBLIC_BASE_PATH=/i-am-here npm run build   # writes out/
```

Then serve `out/` under `/i-am-here/` with any static file server.

Because it is static, the app has no redirects: the old `/app/create` address
is gone, use `/begin`.

---

*All names, places, memories and recordings in the demo are fictional.*
