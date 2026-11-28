# Thahaka — Walkthrough

One section per phase, newest at the bottom.

## Phase 0: Skeleton, Docker and the no-keys shell  (tag: phase-0, Sat 28 Nov 2026 21:15 IST)

### What's new
- The app runs with **no `.env` and no keys**. Home shows three provider chips (Transcription, Jokes AI, Debrief voice), all reading "key not set".
- A pinned **Demo set** card ("Sample Open Mic, Bandra", 5 jokes) labelled **Sample data**, loaded into the browser's IndexedDB on first visit.
- A big **🎤 Record a set** button (disabled until Phase 1), and an empty "Past sets" list.
- Every route (`/record`, `/set/:id`, `/lab`, `/joke/:key`) opens a placeholder, and refreshing any of them works (SPA fallback).
- `GET /api/health` reports which providers are configured.
- Every PRD number lives in `shared/config.ts`, and every PRD Hinglish string in `shared/strings.ts`.

### Try it yourself
1. `npm install && npm run build && npm start`
2. Open http://localhost:3000. You should see the header **Thahaka ठहाका**, three grey "key not set" chips, the disabled Record button and the **Sample data** demo card.
3. Click the demo card → `/set/demo`. Press F5: the page reloads instead of returning a 404.
4. http://localhost:3000/api/health → all `false`, `sttDefault: "bodhan"`.
5. Add a key and restart, e.g. in PowerShell: `$env:GROQ_API_KEY="xxx"; npm start`. The "Jokes AI" chip turns green ("Jokes AI: Groq ✓"). Under Docker, put the key in `.env` instead.
6. Hot reload: `npm run dev`, then open http://localhost:5173.
7. `npm test` → 2 files, 7 tests pass.

### Numbers
- Fresh clone → `npm install` (32 s) → `npm run build` → `npm start`: every route returns 200, health is all `false`, no console errors.
- Demo card appears ~1.5 s after a clean first visit (IndexedDB wiped).
- Client bundle 363 kB JS (116 kB gzip).

### Known limits / next
- **Docker not run yet (Docker isn't installed).** These checks are skipped and must be verified later:
  - [ ] `docker compose up --build` with no `.env`, then http://localhost:3000 shows Home with "key not set" chips.
  - [ ] Refreshing `/set/demo` inside the container doesn't 404.
  - [ ] Copying `.env.example` to `.env` with one key turns that chip green under Docker.
  - [ ] `npm ci` inside node:20-alpine resolves the Linux-musl native binaries (rolldown, tailwind oxide, lightningcss). They are present in `package-lock.json`, but not yet exercised.
- `npm start` doesn't load `.env` by itself. Export variables in the shell, or use Docker (compose reads `.env`).
- The demo set is placeholder "Sample data" until Phase 4 replaces it with a real consented recording.
- `/set/:id` is a placeholder. The real report arrives in Phase 4.
- Your shell has `GROQ_API_KEY` exported, so a plain `npm start` shows "Jokes AI: Groq ✓". The no-keys checks were run with it unset.

### Commits in this phase
```
bb7ffdd docs: add PRD, plan and build rules
e76178a chore: init monorepo workspaces
477e4f4 chore(client): scaffold vite react ts
07ce10b style(client): add tailwind and base theme
3252cdd feat(client): app shell and routes
1ade4f5 chore(server): scaffold express ts
ae7b1cf feat(server): health endpoint reports configured providers
0313826 feat(server): serve client build with spa fallback
9a4f09f feat(shared): config constants from PRD
b56cb5b feat(shared): hinglish UI strings
1cd6db3 feat(shared): data model types
d73f6d4 fix(shared): include DOM lib so Blob type resolves
6e41eea test(shared): vitest setup
ed13f37 feat(client): home screen with demo card and provider chips
5730a01 feat(client): dexie schema
cc6d5a8 feat(client): seed demo set and list sets from dexie
f32c3b1 chore: root build, start and dev scripts
2c17954 chore(docker): multi-stage Dockerfile and compose
cf73769 docs: README quick start and env example
(+ docs(walkthrough): phase 0)
```

## Phase 1: Recorder and storage  (tag: phase-1, Sat 28 Nov 2026 21:35 IST)

### What's new
- **Record a set** is live. `/record` opens the mic with echo cancellation, noise suppression and auto-gain **off**, because they eat crowd laughter.
- **Room check (10 s):** a live level bar and countdown, then a "Room: OK" (< −40 dBFS) or "Room: noisy" chip with the measured baseline. **Skip** uses the first 10 s of the set as the baseline instead.
- **Record screen:** 3-2-1 beeps, then a dimmed full-screen view with a big timer, an energy-only laugh meter (RMS above baseline, smoothed) and a big STOP. A screen Wake Lock is held while recording.
- **Banners:** "Phone door hai, paas rakho." (nothing reaches baseline + 6 dB in the first 30 s) and "Too loud, phone mic se door karo." (> 1% of samples past 0.99 over 5 s).
- **Auto-stop** after 90 s with no speech-level audio.
- **Never lose a set:** audio goes to IndexedDB every 5 s. After a refresh or crash, Home asks "Last set recover karein?" and rebuilds the recording from its chunks.
- **Set page** `/set/:id`: an audio player (seeking works despite MediaRecorder's missing duration header), date, duration, status and the room chip.
- **Mic denied / missing:** a full-screen explainer with Chrome laptop and Android steps, a retry button and a link to the demo set.

### Try it yourself
1. `npm run build && npm start`, then open http://localhost:3000 → **🎤 Record a set** → allow the mic.
2. Stay quiet for the 10 s room check, press **START**, talk and laugh: the meter jumps. Shout to see the clipping banner.
3. Press **STOP**. The set page opens and plays it back. It's also listed on Home under Past sets.
4. Start another set, refresh after ~20 s, then go Home → **Haan, recover karo**.

### Numbers (headless Chrome with a fake mic fed by generated WAVs, driven over CDP)
- Room check on a −53 dBFS noise floor measured **−53.6 dBFS** → "Room: OK".
- 17 s recording → 4 chunks in IndexedDB, playback duration 17.05 s.
- Refresh at 20 s → recovered **15–20 s** of audio (at most one 5 s chunk lost).
- Quiet room → too-far banner at 10 s, gone after 30 s, **auto-stop at 90.0 s**.
- Full-scale square wave → clipping banner.
- Unit tests: 19 passing (`shared/audio.test.ts` covers RMS→dBFS, clipping, the silence timer, the too-far rule and the skipped-baseline path).
- Same record flow also passes under `npm run dev` (React StrictMode double-mount).

### Known limits / next
- **Not yet tested on a real mic or an Android phone.** All checks used Chrome's fake audio device. The phone needs HTTPS (a tunnel, or the Phase 7 live link).
- **Docker still not run** (carried over from Phase 0): `docker compose up --build` with no `.env`, then a record → play round-trip inside the container.
- Clipping detection samples about 2048 samples per 100 ms through an AnalyserNode, not every sample. That's enough to catch sustained shouting; a single click won't trip it.
- Throttled background tabs sample levels about once a second, so the meter and banners lag while the tab is hidden. The recording itself is unaffected.
- If the room check is skipped, the first 10 s of the set (usually the comedian talking) become the baseline, as the PRD specifies. That makes the too-far banner more likely.
- Sets stop at status `pending`. Laugh analysis runs after STOP in Phase 2.

### Commits in this phase
```
af7032a feat(shared): audio math helpers and level tracker
bd99ef3 test(shared): rms, clipping, silence timer
559e457 feat(recorder): request mic with processing disabled
90cbb51 feat(recorder): mediarecorder 5s chunks to indexeddb
b1445ce feat(room): 10s baseline measurement with ok/noisy chip and level bar
1f18eed feat(record): countdown, timer and energy-only laugh meter
36f5877 feat(record): wake lock while recording
69561a2 feat(record): auto-stop after 90s silence, too-far and clipping banners
0783a73 feat(set): playback page
5f210ca feat(recovery): resume unfinished set from chunks
2f27fe8 feat(ui): mic permission explainer
e2affc3 fix(set): no 'not found' flash on demo while it seeds
(+ docs(walkthrough): phase 1)
```
