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

## Phase 2: Laughter detection  (tag: phase-2, Sat 28 Nov 2026 21:55 IST)

### What's new
- **YAMNet runs in the browser.** Google's TF.js model (15.4 MB) is vendored in `client/public/models/yamnet/` by `scripts/fetch-yamnet.sh`, so there's no runtime download and it works offline. Classes are looked up by display name from the bundled class map.
- **Auto-analysis after STOP:** the set page shows "Laughs dhoondh rahe hain…" with a progress bar, then laugh bars over the waveform (width = duration, height = peak dB above room, dotted = uncertain, green = applause), plus a laugh list with strength (Chuckle / Laugh / Big). Tap anywhere to play from there.
- **PRD §7.1 rules in `shared/laughs.ts`:** laugh ≥ 0.6, uncertain 0.4–0.6, applause ≥ 0.5, all gated at baseline + 6 dB. Frames merge when < 0.5 s apart, short events drop, and uncertain/applause go by majority.
- **Lab (`/lab`, footer link):** upload any audio file or pick a recorded set. It shows the laugh-score line, threshold lines and event bars, with live sliders (score, uncertain band, dB gate, merge gap, min duration, energy gate, baseline), zoom, and a label mode (hold a button while the crowd laughs) that gives precision and recall. Labels can be exported and imported as JSON, and a config snippet is printed for `shared/config.ts`.
- **Fallback:** `LAUGHS.detector = 'energy'` in config, plus an automatic switch to energy-only if the model can't load. Energy events are always marked uncertain, for voice confirmation in Phase 5.
- TF.js (~790 kB) is lazy-loaded only on `/lab` and when a set needs analysing. Home stays at 387 kB.

### Try it yourself
1. `npm run build && npm start`, then record a set. When you press STOP, the set page analyses it and draws the laugh bars.
2. Open `/lab`, upload a recording, drag the sliders and watch the bars change. Tick **Label mode**, play the audio, hold the green button during each real laugh, and read the precision and recall.

### Numbers (headless Chrome, WebGL backend)
- **7-minute clip analysed in 28.6 s** (target ≤ 30 s). A 60 s clip takes 13–25 s, mostly one-off model load and warm-up.
- Model sanity check on generated audio: Speech scores **0.99** on SAPI speech and **0.01** on room noise. A SAPI "ha ha ha" reads as speech (0.60), not laughter, and synthetic claps score ≈ 0 for applause, so **0 laughs** is the correct result for synthetic audio.
- Model blocked → energy fallback analysed 60 s in 0.7 s and found all 4 loud stretches, each marked uncertain.
- 38 unit tests (19 new in `shared/laughs.test.ts`, run against the real class map).

### Known limits / next
- **⚠ The acceptance check is still open: recall/precision ≥ 80% on a real consented open-mic recording.** No real laughter recording exists in the repo yet. The thresholds in `shared/config.ts` are still the PRD defaults, untuned. Once a recording exists: open `/lab` → upload → Label mode → tune → paste the snippet into config → note the scores here. *Decision point (PLAN): if recall stays < 60%, switch the default to `energy`.*
- Timings came from headless Chrome. A phone's WebGL may be slower; check on Android with the first real set.
- Laugh event extents use whole YAMNet frames (0.96 s), so a single-frame laugh reads as 0.96 s (Chuckle), and ends can run up to ~0.5 s long.
- The demo set has no audio yet, so its page shows bars without a waveform until Phase 4's real demo.
- Docker still not run (see Phase 0).

### Commits in this phase
```
07399bf chore(scripts): fetch yamnet tfjs model
53c1c11 chore(models): vendor yamnet model and class map
3b2260a feat(shared): laugh frame classification, merging, strength and applause
aa2d33b test(shared): laugh event building
b4be88c feat(analysis): decode and resample to 16k mono
cd2f49b feat(analysis): load yamnet, resolve classes by name, sliced inference
52747ed feat(analysis): analyse sets and store laugh events
ffdf3c7 feat(lab): laugh plot with scores, thresholds and event bars
51bd83c feat(lab): upload audio, live threshold sliders, hand-label precision/recall
89b203f feat(set): auto-analyse after stop and show laugh bars
(+ docs(walkthrough): phase 2)
```

## Phase 3: Transcription (Hinglish bake-off)  (tag: phase-3, Sat 28 Nov 2026 22:15 IST)

### What's new
- **Transcript on every set.** After laughs are found, the set page shows "Transcribe ho raha hai…", then a transcript timeline above the laugh bars. It's Roman by default, with an **Original script** toggle and tap-a-line-to-seek. Failed chunks show "(untranscribed)" and the rest still render.
- **No key → "Transcript unavailable (key not set)"**, and laughs still show.
- **Chunker** (`shared/chunker.ts`): every laugh start is a cut, so a punchline never shares a chunk with its laugh. Between laughs, chunks are ≤ 28 s and cut at the latest pause, and chunks that are > 70% laughter or silence are skipped (not sent, not billed).
- **Server `POST /api/transcribe`:** three provider adapters, each verified against the live docs (28 Nov 2026):
  - **Bodhan** `indic-transcribe` (hi). Its Devanagari output is turned Roman by Bodhan `/transliterate` (`script: roman`; never translated). The docs list no vocabulary field.
  - **Sarvam** `saaras:v4` in `translit` mode, which gives Roman output directly, with vocabulary sent as `keyterms`. *The PRD said v3, but the docs now call v3 legacy.*
  - **Groq** `whisper-large-v3`, `verbose_json`, with a Roman-Hinglish prompt plus vocabulary.
  - The endpoint returns 503 `key_not_set` with no key. A 429 passes through with `Retry-After`, and so do 5xx/timeouts (as 502). A rejected key is a 502 *without* Retry-After, so it isn't retried.
- **Client queue:** 2 chunks at a time, retrying only on Retry-After (max 3). Each chunk is a 16 kHz mono PCM16 WAV from a library-free encoder.
- **Lab → Compare providers:** the first 2 minutes of a set through every keyed provider, side by side, with time and a ₹ estimate.
- `npm start` now reads `.env` from the repo root (Node's built-in loader), so keys work without Docker.

### Try it yourself
1. Put keys in `.env` (see `.env.example`), then `npm run build && npm start`.
2. Record a set and STOP. You'll see laughs, then the transcript. Tap a line and the audio jumps there.
3. `/lab` → **Compare providers** → pick the set and read the three columns. Set `STT_PROVIDER` to the one that reads most like you.

### Numbers
- 66 unit tests (18 new server tests with mocked fetch covering request shapes, retry semantics and the route end to end; 9 chunker; 3 cost; 1 WAV).
- Browser E2E with the provider faked inside the browser (CDP Fetch interception): a 429 is retried after 1 s, a 502 with no Retry-After becomes "(untranscribed)", Roman and original both render, tapping seeks, and chunks were 27.1, 17.5 and 16.5 s (all ≤ 28). With no keys, "Transcript unavailable (key not set)" shows next to the laugh bars. The Compare tab gave Bodhan + Groq columns with ₹ estimates, and "key not set" for Sarvam.
- Live check: the endpoint reached Groq, which **rejected the `GROQ_API_KEY` in the dev shell (401 Invalid API Key)**. It was passed through as non-retryable, as designed.

### Known limits / next
- **⚠ Acceptance still open (needs working keys + a real set):** "5-min set transcribes in ≤ 45 s with only Bodhan", readable Roman text, and **the user picks the default** in the Compare tab. `STT_PROVIDER` stays `bodhan` until then. No provider has been called successfully yet.
- No provider returns per-word confidence, so the PRD's grey low-confidence words have no data source yet. Sarvam and Groq can return word *timestamps*, which aren't used.
- Groq: the `language` field is left unset (auto-detect) and the Roman prompt nudges the script; check in the bake-off. For Phase 4: Groq's deprecations page says the Llama chat models shut down on 16 Aug 2026 (replacements `openai/gpt-oss-20b/120b`), so the LLM model id must be checked live then.
- Chunk audio is decoded again from the recording (≈1 s on a 7-min set) rather than cached.
- Docker still not run (see Phase 0).

### Commits in this phase
```
2712fb4 feat(shared): pause and laugh aware chunker
dcc9b2d test(shared): chunker limits and skipping
7b419c9 feat(audio): wav pcm16 encoder
3e1e15d feat(server): stt provider interface
25fc5fc feat(server): bodhan stt adapter and transliteration to roman
fd909c7 feat(server): sarvam stt adapter
17ec3dc feat(server): groq whisper adapter with hinglish prompt
9156c63 feat(server): transcribe endpoint with key_not_set and 429 passthrough
e3f19d9 test(server): provider adapters with mocked fetch
0d1b942 feat(client): transcription queue with retry-after
d4a7220 feat(set): transcript timeline and script toggle
3d819fc feat(lab): side-by-side provider comparison
(+ docs(walkthrough): phase 3)
```
