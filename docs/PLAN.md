# Thahaka — Development Plan (8 phases)

Read `CLAUDE.md` first, then `docs/PRD.md`. Section numbers like §7.1 refer to the PRD.

**How each phase ends (the phase gate):**
1. Every **Acceptance** check passes, and `npm test` is green.
2. `docker compose up --build` still works with **no `.env`**.
3. Append the phase's section to `docs/WALKTHROUGH.md` (template at the bottom), and update `CHANGELOG.md`.
4. Commit, then `git tag phase-N && git push && git push --tags`.
5. Print the summary for the user, then **stop and wait** for their OK.

**Schedule (IST).** Times are targets. If a phase runs late, cut *(stretch)* items, not the next phase.

| Phase | What | When | User sees at the end |
|---|---|---|---|
| 0 | Skeleton, Docker, demo-mode shell | Sat 18:00–20:00 | App runs from Docker with a Home screen and health chips |
| 1 | Recorder and storage | Sat 20:00–23:30 | Records a set, survives a refresh, plays it back |
| 2 | Laughter detection | Sun 08:00–11:30 | Laugh bars on the waveform of a real recording |
| 3 | Transcription bake-off | Sun 11:30–15:00 | Three providers' Hinglish side by side, and a default chosen |
| 4 | Jokes, metrics, report, demo set | Sun 15:00–20:00 | The full report for a real set, and a demo set with no keys |
| 5 | Voice layer | Mon 08:00–12:00 | Voice setup, spoken debrief, voice edits |
| 6 | Robustness and across nights | Mon 12:00–14:30 | Failure states handled; joke history *(stretch)* |
| 7 | Ship | Mon 14:30–18:00 | Live link, friend test, video, deck, submitted |

**The user's parallel to-dos (not Claude Code's):**
- Get keys for Bodhan, Sarvam and Groq (Sat).
- Create a public GitHub repo called `thahaka` (Sat).
- **Record real consented Hinglish sets with real laughter by Sun 3 pm**: your own set, or a mini open mic with friends. Get written OK from every performer.
- Install Docker Desktop and Chrome.

---

## Phase 0: Skeleton, Docker and the no-keys shell
**Goal:** the hackathon's hardest gate, "starts with `docker compose up` and no keys", passes from the first hour.

### Tasks
1. Init the monorepo layout (PRD §10): root `package.json` with workspaces `client`, `server`, `shared`. Add `.gitignore` (node_modules, dist, .env, demo-src/), `.editorconfig` and the MIT `LICENSE`.
2. **client:** Vite + React + TypeScript (strict) + Tailwind. App shell with a header ("Thahaka" plus the ठहाका logotype), a mobile-first layout, and React Router routes `/`, `/record`, `/set/:id`, `/lab`, `/joke/:key`.
3. **server:** Express + TypeScript. `GET /api/health` returns `{ stt:{bodhan,sarvam,groq}, llm, tts, sttDefault }`, with booleans based on which env vars are set. Serve `client/dist`, and send `index.html` for any other route (SPA fallback).
4. **shared:** `config.ts` (all PRD numbers), `strings.ts` (all PRD Hinglish strings), `types.ts` (the PRD §10 data model). Set up vitest with one sample test.
5. Home screen: a Record button (disabled for now), a "Demo set" card with **placeholder** data labelled "Sample data", and provider chips showing ✓ or "key not set" from `/api/health`.
6. Dexie database with the PRD §10 tables, and a seeding function that loads the demo set on first visit.
7. A multi-stage `Dockerfile` (node:20-alpine): build the client and server, then a slim runtime that runs `node server/dist/index.js`. `docker-compose.yml` has one service `app`, `ports: ["3000:3000"]`, and every env var written as `${VAR:-}`.
8. `.env.example` (PRD §11). A `README.md` with quick start, the env table and a "no keys" note. Start `CHANGELOG.md` and `docs/WALKTHROUGH.md`.

### Suggested commits (≈15)
`chore: init monorepo workspaces` · `chore(client): scaffold vite react ts` · `style(client): add tailwind and base theme` · `feat(client): app shell and routes` · `chore(server): scaffold express ts` · `feat(server): health endpoint reports configured providers` · `feat(server): serve client build with spa fallback` · `feat(shared): config constants from PRD` · `feat(shared): hinglish UI strings` · `feat(shared): data model types` · `test(shared): vitest setup` · `feat(client): dexie schema` · `feat(client): home screen with demo card and provider chips` · `chore(docker): multi-stage Dockerfile and compose` · `docs: README quick start and env example`

### Acceptance
- [ ] `docker compose up --build` with no `.env`, then open http://localhost:3000. The Home screen shows, with chips reading "key not set".
- [ ] Refreshing `/set/demo` doesn't 404 (SPA fallback works).
- [ ] `npm test` passes.

### See it yourself
1. `git clone … && cd thahaka && docker compose up --build`
2. Open http://localhost:3000. You should see the Home screen, the Demo set card and grey "key not set" chips.
3. Copy `.env.example` to `.env`, add one key, and restart. That chip turns green.

---

## Phase 1: Recorder and storage
**Goal:** reliable capture in noisy rooms. A recording is never lost.

### Tasks
1. `useRecorder` hook: `getUserMedia({audio:{echoCancellation:false, noiseSuppression:false, autoGainControl:false}})`. Turning those filters off matters, because they suppress crowd laughter. Use `MediaRecorder` (webm/opus) with 5-second timeslices, and write each chunk to Dexie `Chunk` as it arrives.
2. Room check screen (PRD Step 3): 10 seconds of RMS, giving `roomBaselineDb`. Show the OK or noisy chip, a live level bar and a Skip button.
3. Record screen: 3-2-1 countdown beep, timer, dimmed UI, an **energy-only** live laugh meter (RMS above the baseline, smoothed), a STOP button and Wake Lock.
4. Auto-stop after 90 seconds with no speech-level audio.
5. Banners for "Phone door hai…" and "Too loud…" (PRD §8 rules), from an AudioWorklet or AnalyserNode.
6. Crash recovery: on load, if a `Set` has status `recording` with no stop, show the prompt "Last set recover karein?" and rebuild the blob from its chunks.
7. Set page `/set/:id`: the audio player and basic info (date, duration, baseline). Show "Analysis coming in Phase 2" for now.
8. Mic-permission-denied explainer screen.
9. Unit tests for RMS→dBFS, the clipping detector and the silence timer (as pure functions in `shared/audio.ts`).

### Suggested commits (≈18)
`feat(recorder): request mic with processing disabled` · `feat(recorder): mediarecorder 5s chunks to indexeddb` · `feat(room): 10s baseline measurement` · `feat(room): noisy/ok chip and level bar` · `feat(record): countdown and timer screen` · `feat(record): energy-based live laugh meter` · `feat(record): wake lock while recording` · `feat(record): auto-stop after 90s silence` · `feat(record): too-far and clipping banners` · `feat(recovery): resume unfinished set from chunks` · `feat(set): playback page` · `feat(ui): mic permission explainer` · `refactor(shared): audio math helpers` · `test(shared): rms, clipping, silence timer` · `docs(walkthrough): phase 1`

### Acceptance
- [ ] Record 60 seconds in Chrome (laptop and Android), stop, and play it back.
- [ ] Refresh mid-recording, then reopen. The recovery prompt appears and the audio is recovered.
- [ ] Shouting into the mic shows the clipping banner. Staying silent for 90 seconds auto-stops.

### See it yourself
1. `docker compose up --build`, then open localhost:3000 → **Record a set**.
2. Let the room check run, then talk and laugh for a minute. Watch the meter jump when you laugh.
3. Press STOP. The set appears on Home. Open it and play it.
4. Start another recording, refresh the tab after 20 seconds, and accept "recover".

*Phone test:* `localhost` only works on the same machine. To test on your phone, use the Phase 7 live link, or a tunnel such as `npx localtunnel --port 3000`, because microphone access needs HTTPS.

---

## Phase 2: Laughter detection (the riskiest part, so it comes first)
**Goal:** prove YAMNet finds real laughs in a phone recording of a small, noisy room.

### Tasks
1. `scripts/fetch-yamnet.sh`: download the YAMNet **TF.js** model (from Kaggle / TF Hub, *verify the current URL*) and `yamnet_class_map.csv` into `client/public/models/yamnet/`. **Commit the files**, so there's no runtime download.
2. `client/src/analysis/yamnet.ts`: load the model and class map, and look up indices **by display name** (PRD §7.1).
3. Decode the recording, resample it to 16 kHz mono (OfflineAudioContext), run inference on 30-second slices with overlap, and report progress.
4. `shared/laughs.ts`: frame classification, the dB gate, uncertain frames, merging, dropping short events, applause, strength (PRD §7.1). **Add thorough unit tests** using synthetic frame arrays.
5. **Lab page `/lab`** (a dev tool, linked in the footer): upload *any* audio file **or** pick a recorded set. Show:
   - a waveform with the laugh-score line, the threshold lines, and event bars (solid for certain, dotted for uncertain)
   - live threshold sliders for score, dB gate, merge gap and minimum duration, with immediate re-runs
   - "Export labels" to JSON, plus a mini hand-labelling mode: tap to mark true laughs, then show precision and recall
6. Run analysis automatically after STOP, store the `Laugh` rows, and show the laugh bars on the Set page.
7. Feature flag `LAUGH_DETECTOR=yamnet|energy` in config, so an energy-only fallback exists.

### Suggested commits (≈18)
`chore(scripts): fetch yamnet tfjs model` · `chore(models): vendor yamnet model and class map` · `feat(analysis): load yamnet and resolve classes by name` · `feat(analysis): decode and resample to 16k mono` · `feat(analysis): sliced inference with progress` · `feat(shared): frame classification with db gate` · `feat(shared): merge frames into laugh events` · `feat(shared): laugh strength and applause` · `test(shared): laugh event building` · `feat(lab): upload audio and plot laugh scores` · `feat(lab): live threshold sliders` · `feat(lab): hand-label mode with precision/recall` · `feat(set): auto-analyse after stop and show laugh bars` · `feat(config): energy-only fallback detector` · `docs(walkthrough): phase 2`

### Acceptance
- [ ] On 1 real consented open-mic recording (or a friends' mini open mic), hand-label the laughs in `/lab`. Recall ≥ 80% and precision ≥ 80% with the tuned defaults. **Write the final thresholds back into `shared/config.ts` and note the scores in WALKTHROUGH.**
- [ ] A 7-minute set analyses in ≤ 30 seconds on a laptop.

### See it yourself
1. Open `/lab` and upload your recording.
2. Watch the laugh-score line rise on laughs. The bars appear where the crowd laughed.
3. Drag the sliders and see the events change live.
4. Tap "Label mode", mark the real laughs, and read the precision and recall numbers.

> **Decision point:** if recall is below 60% even after tuning, tell the user and switch the default to `energy`, plus voice confirmation of laughs.

---

## Phase 3: Transcription (Hinglish bake-off)
**Goal:** a readable Roman-Hinglish transcript, and the provider chosen on evidence.

### Tasks
1. `shared/chunker.ts`: cut at pauses and laugh starts, at most 28 seconds, skipping chunks that are mostly laughter or silence (PRD §7.2). Add unit tests.
2. A browser WAV encoder (16 kHz mono PCM16) in `client/src/audio/wav.ts`.
3. Server provider interface `SttProvider { name; transcribe(wav, {lang, vocab}): Promise<{text, words?}> }`, with three implementations. **Read each provider's docs first** (PRD §9):
   - `bodhan.ts`: multipart, `model=indic-transcribe`, `language=hi`
   - `sarvam.ts`: code-mix mode (*verify* the endpoint and fields)
   - `groq.ts`: `whisper-large-v3`, `verbose_json`, `prompt` = a Hinglish style hint plus vocabulary
4. `POST /api/transcribe` (multer, in-memory): choose the provider from the request or `STT_PROVIDER`, run optional Bodhan transliteration to `textRoman` (PRD §7.5), return 503 `{error:"key_not_set"}` when there's no key, and pass through 429 `retry-after`.
5. Client queue: concurrency 2, with retries obeying retry-after (at most 3). Failed chunks become segments with status `untranscribed`. Store the `Segment` rows.
6. Set page: transcript segments in the timeline above the laugh bars, a Roman/original toggle, and tap-to-seek.
7. **Lab → "Compare providers" tab:** pick a set, run the first 2 minutes through every configured provider, and show three columns with timing and cost estimate.
8. Server unit tests for the provider adapters with mocked fetch.

### Suggested commits (≈18)
`feat(shared): pause and laugh aware chunker` · `test(shared): chunker limits and skipping` · `feat(audio): wav pcm16 encoder` · `feat(server): stt provider interface` · `feat(server): bodhan stt adapter` · `feat(server): bodhan transliteration to roman` · `feat(server): sarvam stt adapter` · `feat(server): groq whisper adapter with hinglish prompt` · `feat(server): transcribe endpoint with key_not_set and 429 passthrough` · `test(server): provider adapters with mocked fetch` · `feat(client): transcription queue with retry-after` · `feat(set): transcript timeline and script toggle` · `feat(set): tap transcript to seek audio` · `feat(lab): side-by-side provider comparison` · `docs(walkthrough): phase 3`

### Acceptance
- [ ] With only the Bodhan key set, a 5-minute set transcribes in ≤ 45 seconds, and the Roman text is readable.
- [ ] Unsetting all keys gives "Transcript unavailable (key not set)", and laughs still show.
- [ ] The Compare tab shows all three providers on the same 2 minutes. **The user picks the default**, and it's recorded in `.env.example` and WALKTHROUGH.

### See it yourself
1. Add your keys to `.env`, then run `docker compose up --build`.
2. Open your recorded set: the transcript appears above the laugh bars. Tap a line and the audio jumps there.
3. Open `/lab` → **Compare providers**, choose your set, and read the three columns. Decide which reads most like how you talk.

---

## Phase 4: Jokes, metrics, the report, and the real demo set
**Goal:** the core value. Every joke is rated, the dead zones are found, and it all works with no keys through the demo set.

### Tasks
1. `shared/segmenter.ts`: the heuristic from PRD §7.3, with thorough tests (tag-laugh merging, no-transcript titles, crowd work).
2. `shared/metrics.ts`: laughScore, jokeScore, roomRelative, laughs per minute, dead zones and the low-confidence badge (PRD §7.4), with tests.
3. `POST /api/segment`: a Groq LLM refinement. The prompt states the PRD §7.3 rules, and the output is validated with zod, falling back to the heuristic. Store the model ID from env.
4. Analysis pipeline orchestration with the progress screen (PRD Step 5): laughs → transcribe → segment → metrics → status `ready`. Each step is independent.
5. **The report UI** (PRD Step 7): summary bar, timeline with dead-zone shading, joke cards with strength badges, score, room-relative score, tags and notes, dotted uncertain laughs, and the low-confidence badge.
6. A "Bad joke or bad room?" explainer tooltip on the room-relative score.
7. `scripts/build-demo.ts` (run with `npm run build:demo`): process `demo-src/*` (git-ignored) with your keys into `client/public/demo/demo-set.json` plus `demo-set.ogg`. **Replace the Phase 0 placeholder** with the real consented demo set, and add a credit line, e.g. "Demo performer: X, used with permission".
8. Seed at least **2 nights** of the same material, if recordings exist, to prepare Phase 6.

### Suggested commits (≈22)
`feat(shared): heuristic joke segmenter` · `test(shared): segmenter tag laughs and titles` · `feat(shared): laugh and joke scoring` · `feat(shared): room-relative score` · `feat(shared): dead zone detection` · `feat(shared): low confidence rules` · `test(shared): metrics` · `feat(server): llm segment refinement with zod validation` · `test(server): segment fallback on invalid llm json` · `feat(pipeline): orchestrated analysis with progress` · `feat(report): summary bar` · `feat(report): timeline with dead zones` · `feat(report): joke cards and strength badges` · `feat(report): uncertain laughs dotted` · `feat(report): low confidence badge` · `feat(report): bad joke or bad room explainer` · `feat(scripts): build-demo from consented recordings` · `feat(demo): real demo set replaces placeholder` · `docs(walkthrough): phase 4`

### Acceptance
- [ ] Fresh clone, no `.env`, then `docker compose up`. **The demo set report is complete** (jokes, laughs per minute, dead zones, transcript), all from the static JSON.
- [ ] A new set with keys reaches `ready` in ≤ 60 seconds and shows a sensible joke split. The user agrees with at least 70% of the boundaries.

### See it yourself
1. Without `.env`, run `docker compose up --build` and open the **Demo set**. This is what judges see first.
2. Record a new set with keys. Watch the progress ticks, then explore the report.
3. Look for a red dead zone, tap it, and listen to that stretch.

---

## Phase 5: The voice layer (this is what judges weigh most)
**Goal:** voice is the main way to use the app before, after and around the set.

### Tasks
1. `useSpeech` hook (Web Speech API, `hi-IN`) with hold-to-talk. If the API is unsupported, show the text-box fallback and the banner (PRD §8).
2. **Voice setup** (PRD Step 2): a parser in `shared/setupParser.ts` covering venue, area, crowd (digits plus English and Hindi number words 1–100, e.g. "pandrah", "bees", "tees") and languages. It speaks back the confirmation and supports corrections. Add tests.
3. **Spoken debrief** (PRD Step 6): `POST /api/tts` (Bodhan indic-speak, split by sentence, style `happy`), with a browser `speechSynthesis` fallback that prefers hi-IN then en-IN voices. Add a Replay button.
4. **Command grammar** in `shared/commands.ts`: regex for every PRD Step 8 intent, in **Roman and Devanagari** (e.g. "नाम", "रखो", "हटाओ", "हाँ"), plus number words. Add many tests; there should be about 40 test utterances.
5. `POST /api/command`: LLM intent parsing with zod. Return the top two candidates with confidence.
6. Command executor: rename, merge (confirm), tag, note, confirmLaugh (then rescore), fixWord (then add to vocabulary), replay and delete (confirm). Every action shows a toast with 10-second undo.
7. Disambiguation: two-option buttons, and the help line when nothing matches (PRD Step 8).
8. A "Voice commands" help sheet listing the examples.

### Suggested commits (≈22)
`feat(voice): web speech hold-to-talk hook` · `feat(voice): text fallback when unsupported` · `feat(shared): setup parser with hindi number words` · `test(shared): setup parser` · `feat(setup): voice setup with spoken confirmation` · `feat(server): bodhan tts endpoint` · `feat(voice): debrief with tts and browser fallback` · `feat(shared): command grammar roman` · `feat(shared): command grammar devanagari` · `test(shared): 40 command utterances` · `feat(server): llm command parsing` · `feat(commands): rename tag note` · `feat(commands): merge and delete with confirmation` · `feat(commands): confirm or reject uncertain laughs` · `feat(commands): fix word and grow vocabulary` · `feat(commands): undo toast` · `feat(commands): disambiguation buttons and help line` · `feat(ui): voice commands help sheet` · `docs(walkthrough): phase 5`

### Acceptance
- [ ] The demo script below works start to finish in Chrome. At least 8 of the 10 commands are recognised on the first try.
- [ ] With no keys: the debrief uses browser TTS, commands use the regex grammar, and nothing crashes.

### See it yourself: try saying these, in order
1. On Home, tap 🎤 and say: *"Canvas Laugh Club, Bandra, pandrah log, Hinglish set."* You should hear the confirmation.
2. Record and stop. The debrief should be spoken within a minute.
3. On the report, hold 🎤 for each:
   - "Joke 3 ka naam auto wala rakho"
   - "Five aur six ek hi joke hai" (then say "haan")
   - "Joke 2 ko rewrite tag karo"
   - "Joke 4 wala laugh real tha"
   - "Debrief dobara sunao"
   - "Kuch bhi random" (you should get the help line)

---

## Phase 6: Robustness and across-nights comparison
**Goal:** every PRD §8 failure case behaves, and the "bad joke or bad room" story is visible across nights.

### Tasks
1. Go through PRD §8 row by row and implement whatever is missing:
   - offline queue: status `pending`, process on the `online` event
   - 429/5xx handling: mark segments `untranscribed`
   - noisy-room chip
   - tiny-crowd badges
2. Fix-a-word: tap a grey word and speak the correction (PRD §6 Step 7/8).
3. *(stretch)* Joke matching across sets (PRD Step 9), the `/joke/:key` history screen with verdicts, and the voice intent `history`.
4. PWA: manifest, icons and a service worker caching the app shell and the YAMNet model, so it opens offline.
5. Accessibility pass: big tap targets, contrast, and `aria-live` for status.
6. Lighthouse mobile pass on the report page, fixing obvious problems.

### Suggested commits (≈15)
`feat(offline): pending sets processed when back online` · `feat(errors): untranscribed segments on provider failure` · `feat(ui): noisy room and small crowd badges` · `feat(transcript): tap word and speak correction` · `feat(shared): joke matching across sets` · `test(shared): joke matching` · `feat(history): joke history and verdict` · `feat(commands): history intent` · `feat(pwa): manifest and offline shell` · `fix(a11y): contrast, targets, aria-live` · `docs(walkthrough): phase 6`

### Acceptance
- [ ] DevTools → Network → Offline: record a set and stop. It shows "Processing when online". Go back online and it processes by itself.
- [ ] Set the crowd to 5. Every score shows "Low confidence, small room".
- [ ] *(stretch)* The same joke from 2 nights shows a history row for each night, with a verdict.

### See it yourself
1. Turn your Wi-Fi off, record 30 seconds, and stop. Turn the Wi-Fi back on and watch it process.
2. Open a joke that appears on two nights. Its history shows whether it's the joke or the room.

---

## Phase 7: Ship it
**Goal:** a verified submission by Mon 6 pm. That leaves time for the auto-check to bounce it back and for us to fix it.

### Tasks
1. **Friend test:** a fresh clone into a new folder, then `docker compose up --build` with no `.env`. Fix anything that breaks. Repeat on a second machine if possible.
2. Run `git log -p | grep -iE "api[_-]?key|sk-|gsk_"` to be sure no secrets are anywhere in history.
3. **Live link:** deploy the Dockerfile to Render (free web service) or Railway, set the env vars there, and confirm HTTPS mic access on a phone.
4. README final: screenshots, a features list, quick start, env table, the providers and why they were chosen, and a "How it handles noise and Hinglish" section linking the PRD.
5. `docs/DECK.md`: the deck text (problem and solution, users and their numbers, dependencies and their risks, launch plan) for the user to turn into a PDF. **Every key point is written as text.**
6. `docs/VIDEO_SCRIPT.md`: a shot list, 2:45 maximum (structure below).
7. Final `CHANGELOG.md`, tag `v1.0.0`, push.

### Suggested commits (≈10)
`fix: issues from fresh-clone test` · `chore(deploy): render config` · `docs(readme): screenshots and features` · `docs(readme): noise and hinglish handling` · `docs: pitch deck text` · `docs: demo video script` · `chore(release): v1.0.0`

### Video structure (≤ 3:00, upload to YouTube as unlisted)
1. **0:00–0:15:** the hook. Open-mic footage: "Every set is a test you can't read."
2. **0:15–0:35:** voice setup on a phone, spoken in Hinglish.
3. **0:35–1:20:** a real set being recorded, then STOP, then the spoken debrief playing.
4. **1:20–2:10:** the report: the best joke, a dead zone tapped and played back, and 2 voice edits.
5. **2:10–2:35:** the "bad joke or bad room" score, plus joke history *(if Phase 6 stretch is done)*.
6. **2:35–2:50:** `docker compose up` in the terminal, then the app in the browser, with keys optional.

### Acceptance (submission checklist: PRD §12, all ticked)
- [ ] The repo is public, and the friend test passes.
- [ ] The YouTube link plays in an incognito window, and the video is ≤ 3:00.
- [ ] The deck PDF is ≤ 10 MB and ≤ 30 pages, with its text selectable.
- [ ] The live link works on a phone over HTTPS.
- [ ] Submitted on the dashboard, and the status is "verified" (not bounced back to draft).

---

## WALKTHROUGH.md template (append one per phase)

```md
## Phase N: <name>  (tag: phase-N, <date time IST>)

### What's new
- <user-visible change 1>
- <user-visible change 2>

### Try it yourself
1. <exact command>
2. <exact click or voice line>
3. <what you should see>

### Numbers
- <e.g. laugh recall 84%, precision 81% on set X; 5-min set analysed in 22 s>

### Known limits / next
- <honest list>

### Commits in this phase
<paste: git log --oneline phase-(N-1)..phase-N>
```

## Kick-off prompt to paste into Claude Code
> Read CLAUDE.md, docs/PRD.md and docs/PLAN.md fully. Then start **Phase 0** only. Follow the commit rules, making a small commit after each task. At the end of the phase, run the acceptance checks, update WALKTHROUGH.md and CHANGELOG.md, tag phase-0, push, give me the summary, and stop.

## Each next phase
> Phase N-1 looks good. Start Phase N. Same rules: small commits, acceptance checks, walkthrough, tag, push, summary, then stop.
