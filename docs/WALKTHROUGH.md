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

## Phase 4: Jokes, metrics, the report and the demo set  (tag: phase-4, Sat 28 Nov 2026 23:45 IST)

### What's new
- **The full report** on every set (PRD Step 7):
  - a **summary bar**: duration, jokes, laughs/min, best joke, dead zones, crowd, and the "Low confidence, small room" badge;
  - the **transcript** and the **laugh timeline**, with dead zones shaded red on both;
  - **joke cards**: number, title, punchline, Chuckle/Laugh/Big, laugh seconds, score, **room-relative** score with a **"Bad joke ya bad room?"** explainer, the uncertain-laugh count, crowd work, tags and notes. Tap a card to play from just before its laugh.
- **Analysis progress with ticks** (PRD Step 5): Laughs dhoondh rahe hain… → Transcribe ho raha hai… → Jokes alag kar rahe hain… → Done. Each step is independent: no key, or a failure, skips that step and the rest still render. A reload mid-run resumes.
- **Joke split:** the PRD §7.3 heuristic always runs (tag laughs merge, punchline = segment just before the laugh, 4-word titles or "Joke n (m:ss)"). With a Groq key, an **LLM refinement** (`POST /api/segment`) runs too. It is zod-validated, may merge jokes, and must use every laugh exactly once. Any problem keeps the heuristic.
- **Metrics** (`shared/metrics.ts`), per PRD §7.4:
  - laughScore, jokeScore, and room-relative (score ÷ the night's median non-crowd-work joke, "n/a" when the median is 0);
  - laughs/min, counting uncertain laughs only once confirmed;
  - dead zones: > 45 s without a laugh while someone is talking (judged from the transcript, or YAMNet speech scores);
  - low confidence: crowd < 8 or < 3 laughs.
- **The demo set path:** Lab → upload any recording → **Save as a set** (full pipeline) → **Export for demo** on the report → `npm run build:demo -- --credit "Demo performer: X, used with permission"`. That writes `client/public/demo/demo-set.json` + `demo-set.ogg` (mono Opus via ffmpeg). The credit line is mandatory, and the demo page plays its audio and draws its waveform.

### Try it yourself
1. With no `.env`: `npm install && npm run build && npm start` → open the **Demo set**. You get the full report from static JSON: summary, 5 joke cards, transcript and 3 dead zones. Tap **?** next to Room-relative.
2. Record a set and watch the steps tick, then explore the report.
3. Have a consented recording? `/lab` → upload → **Save as a set** → wait for the report → **Export for demo** → move the file into `demo-src/` → `npm run build:demo -- --credit "…"`.

### Numbers
- 105 unit tests, 39 new: segmenter 9, metrics 16, `/api/segment` 13, chunker +1.
- Fresh clone, no `.env` → `npm ci` (53 s) → build → start: the demo report renders completely (summary "Jokes 5 · Laughs/min 0.9 · Dead zones 3 · Best joke #3 Mummy ko lagta hai · 5.3 s", 5 cards, transcript, explainer).
- Browser E2E with mocked transcribe + LLM: all 4 progress ticks, "AI split" used, LLM called once, the AI title on the card, energy-only laughs shown as uncertain with the low-confidence badge.
- Demo round trip: record → export (735 kB JSON) → build-demo (35 s → 131 kB Ogg, 14 kB JSON) → fresh browser seeds it, plays `/demo/demo-set.ogg` and draws the waveform and report.
- **Bug found and fixed:** in energy-only mode, every chunk was skipped as "mostly laughter" (loud speech is flagged as uncertain laughs), giving an empty transcript. Only certain or confirmed laughs count toward skipping now.

### Known limits / next
- **⚠ Acceptance still open (needs keys + a real set):** "a new set with keys reaches ready in ≤ 60 s with a sensible joke split; the user agrees with ≥ 70% of boundaries". It can't be judged on synthetic audio.
- **The demo is still the placeholder "Sample data"** (no audio). Replace it once a consented recording exists (steps above), and add the performer credit.
- **Seeding 2 nights of the same material (task 8):** needs two real recordings; it moves to Phase 6 with joke history.
- LLM model: `openai/gpt-oss-20b` (Groq marks the Llama ids as shut down on 16 Aug 2026). Not called live yet, because the dev shell's Groq key is invalid. `LLM_MODEL` overrides it.
- Docker still not run (see Phase 0).

### Commits in this phase
```
101d65c feat(shared): heuristic joke segmenter
4ae616e test(shared): segmenter tag laughs and titles
8ac7520 feat(shared): laugh and joke scoring, room-relative score, dead zones, low confidence
ac3cc35 test(shared): metrics
f84899b feat(server): llm segment refinement with zod validation
e49b274 test(server): segment fallback on invalid llm json
bb6875d fix(server): reject llm splits that leave laughs out
6dfea18 feat(pipeline): orchestrated analysis with progress
02f7dbd feat(report): timeline with dead zones
e033ac4 feat(report): summary bar, joke cards, strength badges, low confidence, bad joke or bad room
5851e6e feat(sets): import recordings and export sets for the demo
6132463 fix(chunker): don't skip chunks for unconfirmed uncertain laughs
0036be4 feat(scripts): build-demo from consented recordings
(+ docs(walkthrough): phase 4)
```

## Phase 5: The voice layer  (tag: phase-5, Mon 30 Nov 2026 01:35 IST)

### What's new
- **Voice setup on Home** (PRD Step 2). Hold 🎤 and say *"Canvas Laugh Club, Bandra, around pandrah log, Hinglish set."* The app fills Venue / Area / Crowd / Language and says back **"Canvas, 15 log, Hinglish. Phone ko stage ki taraf rakho."** Speak again to correct one field ("crowd bees hai"), or tap a field to type. Nothing understood → the PRD help line, spoken. The setup is saved with the set at START.
  - `shared/numbers.ts`: digits, Devanagari digits, English words (incl. "twenty five") and Hindi number words 1–100 in Roman (with common spellings: pandrah/pandra, bees, tees, …) and the common Devanagari ones.
  - `shared/setupParser.ts`: works **without punctuation** (Web Speech rarely adds commas), knows ~65 open-mic areas/cities, and merges corrections.
- **Spoken debrief** (PRD Step 6). As soon as the analysis after STOP finishes, the debrief is spoken from the PRD template (the longest dead zone is named). **▶ Replay** sits under the summary with the debrief text, and the line says which voice spoke (Bodhan or browser).
  - `POST /api/tts`: Bodhan `indic-speak` (`{model, input, voice, instructions: {"lang":"hi","style":"happy"}}`, WAV back), one sentence per request, the next sentence fetched while one plays. `BODHAN_TTS_VOICE` = Kavya (default), Suhani or Amit.
  - Fallback: no key, `TTS_PROVIDER=browser`, or any TTS error → the browser's `speechSynthesis`, hi-IN voice first, then en-IN. After a non-retryable TTS error the app stops calling Bodhan for the rest of the tab session (saves credits).
- **Voice edits on the report** (PRD Step 8). A sticky bar at the bottom: hold 🎤 (or tap ⌨ to type). Intents: rename, merge, tag, note, confirmLaugh, fixWord, replay, delete.
  - `shared/commands.ts`: regex grammar in **Roman and Devanagari** (words in either script map to one Roman vocabulary; titles and notes keep the words as spoken). Joke numbers as digits, words ("teen", "five", "पांच"), ordinals ("teesre joke") or "is joke" (the joke playing or last tapped).
  - Parse order: regex → `POST /api/command` (Groq LLM, zod-validated, top two candidates with confidence) → help line **"Samjha nahi. Bolo jaise: 'joke 3 ka naam … rakho'."**
  - Two readings (regex matched two intents, or the LLM's top two within 0.15) → two buttons.
  - **Merge and delete always confirm**: "Joke 5 aur 6 merge karun? Haan ya nahi?" is spoken and shown; answer by voice ("haan / yes / kar do" or "nahi / no / mat karo") or by button.
  - confirmLaugh marks the joke's uncertain laughs confirmed/rejected (all its laughs if none are uncertain) and **rescores** the night; merge/delete renumber and rescore.
  - **Word fix:** Transcript → **✎ Word fix** → tap the wrong word → say "Galat hai, chai-wala bola tha". The word is replaced and added to the vocabulary sent to the transcriber next time.
  - Every edit shows a toast with **Undo for 10 s** (a snapshot of the set's jokes, laughs and segments).
  - **Voice commands ?** help sheet with an example per intent.
- **No Chrome speech?** The 🎤 becomes a text box with the banner "Voice commands need Chrome" (PRD §8).

### Try it yourself
1. `npm run build && npm start` (no `.env` needed), open http://localhost:3000 in **Chrome**.
2. Hold **🎤 Venue, crowd batao**, say *"Canvas Laugh Club, Bandra, around pandrah log, Hinglish set"*, release. You hear and see the confirmation. Say *"crowd bees hai"*: the crowd becomes 20.
3. Open the **Demo set** → **▶ Replay**: the debrief is spoken.
4. Hold 🎤 at the bottom and try: *"Joke 3 ka naam auto wala rakho"* · *"Four aur five ek hi joke hai"* (then *"haan"*, then **Undo**) · *"Joke 2 ko rewrite tag karo"* · *"Joke 4 wala laugh real tha"* · *"Debrief dobara sunao"* · *"Kuch bhi random"* (help line).
5. Record a set and STOP: the debrief is spoken when the ticks finish.

### Numbers
- 221 unit tests (116 new): numbers 21, setup parser 11, debrief 5, **command grammar 66 (43 utterances: 33 Roman + 10 Devanagari, 6 misses, 15 yes/no)**, `/api/tts` 7, `/api/command` 6.
- Browser E2E `t14-voice` (no keys, typed path, speech output captured): **20/20 PASS**: setup confirmation and correction, help line, Replay debrief in the browser voice, rename + undo, tag, note, laugh confirm, merge confirm + "haan" + undo, delete + "nahi", replay by voice, help line, Devanagari rename, word fix.
- Demo-script commands recognised by the regex grammar on the first try: **6/6** typed (the PRD's 10-command target needs a real Chrome mic run; see limits).
- **Real API calls this phase: Groq 2, Bodhan 2.**
  - Groq: 1 `POST /api/command` via curl ("teesre joke ko keep wala tag de do yaar" → `tag {joke 3, keep}`, 0.95), 1 through the browser UI ("teesre wale joke pe keep laga do yaar" → toast "Joke 3 pe #keep lag gaya"). The dev-shell Groq key works now.
  - Bodhan: 1 direct TTS call and 1 through the app. Both returned **403 `key_model_access_denied`: this key can only use `indic-transcribe`**. The app fell back to the browser voice as designed, and stopped calling Bodhan TTS after the first refusal.

### Known limits / next
- **Bodhan TTS is unverified with a working key.** The request matches the docs, but this key isn't allowed `indic-speak`. To hear the Bodhan voice, enable `indic-speak` on the key in the Bodhan console. Until then the "Debrief voice: Bodhan ✓" chip is optimistic (it only checks that a key is set), and the debrief uses the browser voice. Bodhan **transliteration** (`indic-transliterate`) is likely refused by the same key; it falls back to the original script.
- Real-mic recognition (Web Speech in hi-IN) was **not** tested here: headless Chrome has no speech service. The grammar was built for what Chrome emits (Roman words, Devanagari words, digits, no punctuation), but the "8 of 10 on the first try" check needs a person and a mic.
- Low-confidence grey words: no provider returns word confidence, so there's nothing to grey out. Word fix works on any word instead.
- `split` and `history` intents are *(stretch)* and not done.
- Sarvam: supported but untested (no key).

### Commits in this phase
```
8322c64 feat(shared): spoken number words in hindi, english and devanagari
d6e782d feat(shared): voice setup parser with hindi number words
9196001 feat(voice): web speech hold-to-talk hook with text fallback
73cd3d5 feat(server): bodhan tts endpoint
39454fd feat(voice): debrief text and tts with browser speech fallback
ae4c470 feat(report): spoken debrief after analysis with replay
86ef1f4 feat(setup): voice setup with spoken confirmation and corrections
1a81e64 feat(shared): command grammar in roman and devanagari with yes/no
9382229 test(shared): 43 command utterances in both scripts
355cadf feat(server): llm command parsing with zod and two candidates
b751d86 feat(commands): executor for rename, tag, note, merge, delete, laugh review and word fix with undo snapshots
de388e2 feat(transcript): tap a word to fix it by voice
4d1e3bd feat(commands): voice edits on the report with confirmations, two-option buttons, help line, undo toast and help sheet
d1bb9e0 fix(setup): don't take filler like 'kuch nahi' as a venue
20bda42 test(e2e): voice setup, debrief and voice edits end to end
1802bf8 docs(env): tts voices and the llm default
(+ docs(walkthrough): phase 5)
```

## Phase 7: Ship it, preparation only  (tag: phase-7, Mon 30 Nov 2026 01:48 IST)

Done ahead of Phase 6, as asked. **Nothing was deployed, uploaded, made public or tagged v1.0.0.** Those steps are the owner's (see `docs/STATUS.md`).

### What's new
- **Docker verified for the first time.** `docker compose up` with no `.env` (and the shell's keys unset) → the container serves the app on http://localhost:3000. `/api/health` reports every provider false; `/set/demo` → 200 (SPA fallback); the demo JSON and the YAMNet model are served; `/api/tts` and `/api/command` answer 503 `key_not_set`. Image size 228 MB.
  - Against the container, browser E2E `t14-voice` passed **20/20** and `t11-report` (demo only) passed **6/6**: summary, 5 joke cards, transcript with dead zones, and the explainer.
  - **Found and fixed:** in this sandbox `npm ci` inside the build died with "Exit handler never called!" but **exited 0**, so the build failed later with a confusing `tsc: not found`. The Dockerfile now checks that `tsc` and `vite` were installed right after `npm ci` and fails there. (The cause here was the sandbox's TLS-intercepting proxy (`SELF_SIGNED_CERT_IN_CHAIN`). To build here, the sandbox CA was injected with a scratch-only Dockerfile copy; the committed Dockerfile has no proxy or CA changes.)
- **`render.yaml`** (Render Blueprint: one free Docker web service, health check `/api/health`, keys as `sync: false`, auto-deploy off) and **`docs/DEPLOY.md`** with exact steps for Render (Blueprint or by hand) and Railway.
- **README final:** screenshots, features, quick start, env table, providers and why, "How it handles noise and Hinglish", voice command table, "Sarvam: supported but untested".
- **`docs/DECK.md`:** 13 slides of deck text: problem, solution, voice, "bad joke or bad room?", how it works, users, numbers (estimates labelled), dependencies with cost and risk, launch plan.
- **`docs/VIDEO_SCRIPT.md`:** 9 shots in 2:45, voice-over lines and a checklist.
- **Secrets scan:** `git log -p | grep -iE "api[_-]?key|sk-|gsk_"` → only variable names, docs and test placeholders (`'gk'`, `'bk'`). A second scan for key-shaped strings (`gsk_…`, `sk-…`) and for the first 12 characters of the two keys in this shell found **0** hits in all history.

### Try it yourself
```bash
docker compose up --build
```
Then open http://localhost:3000. You'll see the Home screen with "key not set" chips; the Demo set opens to a full report.

### Numbers
- Real API calls: **none** in this phase.
- Docker build: ~2.5 min `npm ci` + ~10 s build; image 228 MB.

### Known limits / next
- **Not done (owner's steps):** make the repo public, deploy to Render, test the phone over HTTPS, record the video, make the deck PDF, the friend test on another machine, tag v1.0.0. All are in `docs/STATUS.md`.
- The demo set is still the "Sample data" placeholder until a consented recording is processed.
- The git proxy in this session refuses tag pushes (HTTP 403), so the `phase-5` and later tags exist only locally. Run `git push --tags` from your machine (see STATUS).

### Commits in this phase
```
40f90f3 fix(docker): fail fast when npm ci crashes but exits 0
87a6e3d chore(deploy): render blueprint and written deploy steps (not deployed)
96831cb fix(ui): help sheet scrolls and quotes only spoken examples
6f42704 docs(readme): screenshots, features and providers
d48148f docs: pitch deck text
0cee4ff docs: demo video script
ebb5c07 docs(video): fit the shot list into 2:45
(+ docs(walkthrough): phase 7 prep)
```

## Phase 6: Robustness (non-stretch items)  (tag: phase-6, Mon 30 Nov 2026 01:55 IST)

Done after the Phase 7 preparation, as asked. Joke history across nights *(stretch)* was skipped.

### What's new
- **Offline queue** (PRD §8). A set stopped while offline stays `pending` and shows **"Processing when online"** ("Set phone mein save hai. Internet aate hi analysis apne aap shuru hoga."). Nothing runs (a keyless "skip" would wrongly mark it ready). On the `online` event, or when the app next opens online, every pending set is analysed by itself, even if its page isn't open. A second caller (the set page) joins the running job and sees its ticks.
- **Untranscribed segments:** chunks that still fail after 3 Retry-After retries were already stored as "(untranscribed)" (Phase 3). Now the report also says "N hisse transcribe nahi ho paaye." with a **Dobara transcribe karo** button, which reruns only the transcript and the joke split.
- **Badges:** past-set cards on Home show **Room: noisy**, **Low confidence, small room** (crowd < 8) and the pending state. The report header shows the low-confidence badge, and **✎ Venue / crowd** lets you fix the venue, area or crowd after the set. Setting crowd 5 puts "Low confidence, small room" on the summary and every joke card.
- **Fix-a-word** was done in Phase 5 (✎ Word fix → tap → speak the correction).
- **PWA:** `manifest.webmanifest`, icons (192, 512, maskable, SVG, apple-touch) and a hand-written `sw.js`. Install precaches the app shell, the demo set and the **YAMNet model (all 4 shards + class map)**. Hashed assets and the model are served cache-first; pages network-first with the cached shell as fallback; `/api/*` is never cached. The worker is registered in production builds only.
- **Accessibility:** every tap target is ≥ 44 px (the "?" explainer has an enlarged hit area), visible keyboard focus, `prefers-reduced-motion`, a page `h1` on Home, valid list semantics, and `aria-live` on progress, toasts, confirmations and the debrief.
- **Lighthouse fixes:** gzip (`compression` middleware) and `robots.txt`.

### Try it yourself
1. `npm run build && npm start`, then open http://localhost:3000 in Chrome.
2. DevTools → Network → **Offline**. Record 30 s and STOP: you see "Processing when online". Switch back to **No throttling**: the ticks start by themselves.
3. On any report: **✎ Venue / crowd** → crowd 5 → Save. Every score shows "Low confidence, small room".
4. Load the app once online, then go offline and reload: Home, the demo report and laugh detection still work. Chrome's address bar offers **Install**.

### Numbers
- Browser E2E `t15-offline`: **7/7 PASS** (onLine false → banner → nothing runs → `online` → analysis starts → report; crowd 5 → low confidence; no key → transcript unavailable).
- PWA check (Playwright): 14 files precached, including 6 YAMNet files. Offline reload shows Home, an offline deep link to `/set/demo` renders the report, and a YAMNet shard is served offline: **3/3 PASS**.
- axe-core 4.10 (WCAG 2 A/AA + best practice) on `/`, `/set/demo` and `/lab`: **0 violations** (was 2 on Home).
- Lighthouse 12 mobile on `/set/demo`: performance **80 → 95** (FCP 3.2 → 1.7 s, LCP 3.8 → 2.2 s), best practices 100, SEO **91 → 100**. Lighthouse's own accessibility score couldn't be computed: its bundled axe can't parse Tailwind v4's `oklch()` colours. The standalone axe run above covers it.
- Re-ran everything against the **Docker** image built from this tree, with no keys: t14 20/20, t15 7/7, PWA 3/3.
- Real API calls this phase: **none**.

### Known limits / next
- Joke history across nights, the `history` intent and seeding two nights *(stretch)*: not done.
- The service worker can't precache the lazily loaded TF.js analysis chunk (its hashed name isn't in `index.html`). It's cached the first time a set is analysed online, so a phone's first-ever analysis needs the network.
- `/record` wasn't checked by axe (it needs a mic).
- Lighthouse was run on the Node server, not on Render's CDN.

### Commits in this phase
```
f1f36aa feat(offline): pending sets processed when back online
3c3247e test(e2e): offline set processed when back online
ef10483 feat(ui): noisy room and small crowd badges, editable crowd on the report
0d2d72d feat(pwa): manifest and icons
faab010 feat(pwa): service worker caches the app shell and the yamnet model for offline use
46ca670 fix(a11y): tap targets, focus ring, reduced motion, heading and list semantics
9457bb3 perf(server): gzip responses and add robots.txt
(+ docs(walkthrough): phase 6)
```

## UI round: the laugh heartbeat and three languages  (Mon 30 Nov 2026, ~03:00 IST)

Chosen by the owner from three design rounds (canvas: Round 3 "K · Laugh heartbeat"; logo 1 "Grin").

### What's new
- **Look:** ink on warm paper, IBM Plex Sans (bold, tight) and Plex Mono labels, turmeric yellow for highlights, tomato red only for dead zones. Cards have a 2 px ink outline and a hard shadow. Animations: the graph draws itself, pins pop in, laugh bars fill with a spring, strength stamps land, the mic pill shows a scrolling heartbeat while listening.
- **Laugh heartbeat** on the report (`shared/heartbeat.ts` + `LaughHeartbeat.tsx`): laughs are spikes (height from duration and loudness), talking is a small wiggle, dead zones are a red flatline with "flatline · 89 s". Unsure laughs are dashed; rejected ones disappear. Numbered pins on each joke's biggest laugh pick the joke, play from just before it and scroll to its card; tapping elsewhere seeks; a red playhead follows the audio.
- **Languages:** English is now the default for every screen and spoken line. The header switcher offers हिन्दी and Hinglish (the PRD strings, unchanged). The choice also sets speech recognition (en-IN / hi-IN), the browser voice and Bodhan's TTS language. Commands still parse in all three.
- **Logo:** the Grin mark in the header, app icon, maskable icon and favicon.

### Numbers
- 240 unit tests (strings in three languages with a key-parity test, English command phrasings, heartbeat geometry).
- Browser E2E: t14-voice 20/20 (pinned to Hinglish), t15-offline 7/7, plus an English run: setup confirmation "Canvas, 15 people, Hinglish. Point the phone at the stage.", "Rename joke 3 to Auto driver", "Merge 4 and 5" → "yes" → 4 jokes.
- Real API calls: none.

### Known limits
- Hindi translations are mine; have a native speaker read them once.
- The Lab and the recording screen keep their earlier layouts (recording stays dark on purpose).

## API calls made this session (Phases 5, 7 prep, 6)

| Provider | Real calls | What |
|---|---|---|
| Groq | **4** | `/api/command` ×2 (curl + UI, parsed correctly), `/api/segment` ×1 (valid split), Roman fallback ×1 (through the UI) |
| Bodhan | **12** | (readiness check added: STT ×2 = 200, TTS ×3 = 200, transliterate ×2 = 404.) Earlier: | `indic-speak` TTS: 2 × **403** with the old key (it only allows `indic-transcribe`), then **1 × 200 with `BODHAN_TTS_API_KEY`** (24 kHz mono WAV, as expected). Transliteration with `BODHAN_TRANSLITERATE_API_KEY`: 2 × **404 Not Found** (`/transliterate` as documented, then `/v1/transliterate` as the one retry) → **unverified**; the app falls back to the original script |
| Sarvam | **0** | No key. Supported but untested |

Every unit test mocks `fetch`; no build, startup or watch script calls a provider.
