# Thahaka — Product Requirements Document (Round 2 prototype)

**Hackathon:** Scaler × Wispr Flow, "India Runs on Voice", Round 2
**Theme:** Livelihoods and small business
**Builder:** Dewashish Lambore (solo)
**Deadline:** Mon 30 Nov 2026, 11:59 pm IST. Internal target: Mon 6 pm.
**Version:** 1.0 (28 Nov 2026)

---

## 1. One-line summary
A comedian presses record and performs. Thahaka listens to the set and the audience's laughter, splits the set into jokes, and tells the comedian out loud which jokes landed, where the set went dead, and whether a weak night was the joke's fault or the room's.

## 2. Problem
India's stand-up scene runs on hundreds of open mics a week in Mumbai, Bengaluru, Pune, Delhi and Hyderabad. New comedians do 3–5 sets a week to crowds of 5–40 people, mostly in Hinglish or regional languages. Their only feedback is a phone recording that they rewatch for hours, or more often their memory. Small, unpredictable crowds make one bad night feel like a bad joke. Good material gets cut, and weak material survives for months.

## 3. Users

| | Primary user: the open-mic comedian |
|---|---|
| Who | Amateur and early-career stand-up comedians, aged 18–35 |
| Where | Mumbai, Bengaluru, Pune, Delhi, Hyderabad, plus tier-2 cities |
| Languages | Hinglish (mid-sentence Hindi–English switching), plus Marathi, Kannada, Tamil and Bengali words. Strong regional accents |
| Setting | Noisy cafés and bars. Phone on a stool, stand or in a pocket. Crowd of 5–40 |
| Device | An Android phone in Chrome (main), or a laptop in Chrome (demo) |
| Frequency | 3–5 sets a week, each 5–7 minutes |

## 4. Goals and non-goals

### Goals for this prototype (Round 2)
- G1. **One core flow working end to end, by voice:** voice setup → record → laugh detection → transcription → joke split → spoken debrief → report → voice edits.
- G2. The app **starts and shows its main screen with zero API keys**, including a fully analysed demo set.
- G3. Hinglish transcripts readable in Roman script.
- G4. Robust to noisy rooms and tiny crowds. Honest about low confidence.
- G5. Comparing the same joke across nights *(stretch)*.

### Non-goals (left for the Round 3 finale)
- Excluding the comedian's own laugh via a voice sample.
- Accounts, login, cloud sync and sharing.
- Native mobile apps.
- Real-time transcription during the set.
- Speaker diarization and automatic crowd-work detection from audio. The LLM label alone is enough.

## 5. Success criteria for the prototype

| # | Criterion | Target |
|---|---|---|
| S1 | `docker compose up` on a fresh clone with no `.env`, then open `localhost:3000` | Home screen plus a demo report, zero errors |
| S2 | Laugh detection against hand labels on 1 real recording | ≥ 80% of real laughs found, ≤ 20% false laughs |
| S3 | Time from STOP to the spoken debrief for a 5-minute set | ≤ 60 seconds |
| S4 | Voice commands in the demo script recognised on the first try | ≥ 8 of 10 |
| S5 | Hand-written code during the hackathon | ≥ 300 lines (rule). We expect 2,000+ |

## 6. User flow and voice UX (exact behaviour)

All spoken and displayed strings below are defaults. Keep them in `shared/strings.ts`.

### Step 1: Home
- Shows a big **Record a set** button, a list of past sets, and a pinned **Demo set** card that is always present.
- Header chip: providers status (from `/api/health`), e.g. "Transcription: Bodhan ✓", or "Transcription: key not set".

### Step 2: Voice setup
- The user taps 🎤 and speaks, e.g. *"Canvas Laugh Club, Bandra, around pandrah log, Hinglish set."*
- The app parses `venue`, `city/area`, `crowdSize` (understands digits, English and Hindi number words 1–100), and `languages`.
- The app speaks and shows: **"Canvas, 15 log, Hinglish. Phone ko stage ki taraf rakho."**
- Any field can be corrected by speaking again ("crowd bees hai") or by tapping to edit.
- If nothing is understood: **"Samjha nahi. Bolo jaise: 'Canvas, Bandra, 15 log, Hinglish'."**
- Missing fields are allowed. Default crowd size is unknown.

### Step 3: Room check (10 seconds, automatic)
- Measures the background RMS level in dBFS, which becomes `roomBaselineDb`.
- Shows **Room: OK** if baseline < −40 dBFS, otherwise **Room: noisy**. Also shows a live mic-level bar.
- The user can skip it. Skipping uses the first 10 seconds of the recording as the baseline.

### Step 4: Record
- Starts when the user taps START or says "start". A 3-2-1 countdown beep plays.
- The screen dims and shows a timer and a live **energy-based** laugh meter.
- **Voice commands are disabled while recording.**
- Audio is saved to IndexedDB in 5-second chunks, so it survives a crash or refresh.
- Banners during the set:
  - Speech level too low in the first 30 seconds: **"Phone door hai, paas rakho."**
  - Clipping (more than 1% of samples at |x| > 0.99 over 5 seconds): **"Too loud, phone mic se door karo."**
- Stops when the user taps STOP, or automatically after **90 seconds** with no speech-level audio.
- Screen Wake Lock is requested while recording.

### Step 5: Analyse (progress screen)
Shows these steps with ticks: Laughs dhoondh rahe hain… → Transcribe ho raha hai… → Jokes alag kar rahe hain… → Done. Each step works independently. If transcription fails or the key isn't set, the report still shows laughs, laughs per minute and dead zones, with the transcript replaced by "Transcript unavailable (key not set)".

### Step 6: Spoken debrief
Spoken within 60 seconds of STOP, from a template:
> "{n} jokes, {lpm} laughs per minute. Sabse bada laugh: {bestTitle}, {bestDur} seconds. {deadZoneLine}"

where `deadZoneLine` is either "Dead zone {mm:ss} pe, {dur} seconds bina laugh." or "Koi dead zone nahi, badhiya."

Spoken with Bodhan TTS if a key is set, otherwise with the browser's `speechSynthesis` (prefer a `hi-IN` voice, then `en-IN`). A ▶ Replay button is available.

### Step 7: Report screen
- **Summary bar:** duration, joke count, laughs per minute, best joke, number of dead zones, crowd size, and a low-confidence badge if needed.
- **Timeline:** transcript segments in order, with laugh bars under the text (width = duration, height = peak dB above the room). Dead zones are shaded red. Tapping anywhere plays the audio from that point.
- **Joke cards (one per joke):** number, title, punchline text, strength badge (**Chuckle / Laugh / Big**), laugh duration, score, room-relative score, tags and notes.
- **Uncertain laughs** are drawn as dotted bars.
- **Low-confidence words** (where the provider reports confidence) are grey and underlined.

### Step 8: Voice edits
The user taps and holds 🎤, speaks, and releases. Supported intents:

| Intent | Example utterances (Roman or Devanagari must both parse) | Action |
|---|---|---|
| `rename` | "Joke 3 ka naam Bangalore traffic rakho", "rename joke 3 to Bangalore traffic" | Rename |
| `merge` | "Five aur six ek hi joke hai", "merge 5 aur 6" | **Confirm first**, then merge |
| `split` *(stretch)* | "Joke 4 ko yahan todo" | Split at the current playback time |
| `tag` | "Joke 7 ko rewrite tag karo" | Add a tag (rewrite / keep / cut / new) |
| `note` | "Joke 2 note: second line cut karna hai" | Attach a note |
| `confirmLaugh` | "Joke 4 wala laugh real tha" / "fake tha" | Mark uncertain laughs as confirmed or rejected, then rescore |
| `fixWord` | "Galat hai, chai-wala bola tha" (with a word selected) | Replace the word and add it to the vocabulary |
| `history` *(stretch)* | "Bangalore traffic ka history dikhao" | Open the joke history |
| `replay` | "Debrief dobara sunao" | Replay the debrief |
| `delete` | "Joke 9 hatao" | **Confirm first**, then delete |

Rules:
- **Destructive intents (merge, delete) always confirm.** For example: **"Joke 5 aur 6 merge karun? Haan ya nahi?"** "haan / yes / ha / kar do" confirms; "nahi / no / mat karo" cancels.
- **Parse order:** regex grammar first, then the LLM (if a key is set), then a fallback.
- **Ambiguous** (the LLM's top two options are within 0.15 confidence, or the regex matched two intents): show the two likeliest options as buttons.
- **No match:** **"Samjha nahi. Bolo jaise: 'joke 3 ka naam … rakho'."**
- Every successful action shows a toast and is undoable for 10 seconds.

### Step 9: Across nights *(stretch)*
- Jokes match across sets if their titles match after normalising (lowercase, no punctuation), or if their texts have trigram similarity ≥ 0.8.
- The joke history screen shows a table of date, venue, crowd, score and room-relative score, plus a verdict:
  - "Strong joke" if the median room-relative score is ≥ 1.2.
  - "Weak joke" if it's ≤ 0.6 in at least 3 rooms.
  - Otherwise "Room-dependent".

## 7. Analysis specification

All numbers live in `shared/config.ts`.

### 7.1 Laughter detection (YAMNet, in the browser)
- Model: YAMNet TF.js graph model, **bundled in `client/public/models/yamnet/`** (no runtime download). Load the class map CSV alongside it.
- Look up class indices **by display name** from the CSV, never hard-coded:
  - laugh classes: `Laughter`, `Giggle`, `Snicker`, `Belly laugh`, `Chuckle, chortle`, `Baby laughter`
  - `Applause`, `Cheering`, `Speech`
- Input: the recording decoded with `AudioContext.decodeAudioData` and resampled to **16 kHz mono** with `OfflineAudioContext`.
- Run it on 30-second slices with ~1 second of overlap, to keep memory low. Show progress.
- YAMNet frames are 0.96 seconds long with a 0.48-second hop. For each frame:
  - `laughScore` = the highest score among the laugh classes.
  - `applauseScore` = the highest of Applause and Cheering.
  - `speechScore` = the Speech score.
  - `frameDb` = the frame's RMS in dBFS.
- A frame is a **laugh frame** if `laughScore ≥ 0.6` AND `frameDb ≥ roomBaselineDb + 6`.
- A frame is an **uncertain frame** if `0.4 ≤ laughScore < 0.6` AND the same dB rule holds.
- Applause frames (applauseScore ≥ 0.5) count as laughter with `kind = "applause"`.
- **Event building:** merge consecutive laugh or uncertain frames whose gap is < 0.5 seconds, then drop events shorter than 0.5 seconds.
  - An event is `uncertain` if more than half of its frames are uncertain.
  - Each event stores `start`, `end`, `duration`, `peakDbAboveRoom`, `meanScore`, `kind`, `uncertain`, and `confirmed` (null / true / false).
- **Strength** by duration: **Chuckle** < 1 s, **Laugh** 1–3 s, **Big** > 3 s or any applause.
- **Live meter** during recording is **energy only** (the RMS above the baseline), to save battery. YAMNet runs after STOP.

### 7.2 Chunking for transcription
- Cut points are pauses: frames where `speechScore < 0.3` and `frameDb < baseline + 3` for ≥ 0.4 seconds. Every laugh event start is also a cut point.
- Chunks are at most **28 seconds** long, which is under Bodhan's 30-second limit. If no pause is found, cut hard at 28 seconds.
- **Skip chunks** where more than 70% of the audio is laughter or silence. This saves cost, as Bodhan's docs advise.
- Encode each chunk as a 16 kHz mono 16-bit PCM WAV (a few lines of code; no library needed).
- Send chunks to `/api/transcribe` with `offset` (seconds). Use concurrency 2, and on HTTP 429 obey `retry-after` with a maximum of 3 retries.
- Each chunk becomes one transcript segment: `{start: offset, end: offset + chunkDur, text, textRoman}`.

### 7.3 Joke segmentation
- **Heuristic (always runs, no key needed):**
  - Each laugh event (after confirmation and rejection) ends a joke.
  - The joke's **punchline** is the last transcript segment ending within 2 seconds before the laugh starts.
  - The joke's **setup** is everything since the previous joke ended.
  - Laughs less than 4 seconds apart, with no speech segment between them, merge into one joke (a tag laugh).
  - The title is the first 4 words of the punchline. If there's no transcript, it's "Joke {n} ({mm:ss})".
- **LLM refinement (if `GROQ_API_KEY` is set):** send the segments, laughs and the heuristic jokes, and ask for JSON:
  ```
  { jokes: [{ title, start, end, punchlineSegmentIndex, laughIds[], isCrowdWork }] }
  ```
  - Validate the response with zod. If it's invalid, fall back to the heuristic.
  - Titles must be 2–4 words in the same Hinglish as the set. The LLM may merge but must not invent laughs.

### 7.4 Metrics
- `laughScore(event) = duration × (1 + clamp(peakDbAboveRoom, 0, 20) / 10)`. Rejected events count 0.
- `jokeScore` = the sum of its events' laughScores.
- `roomRelative = jokeScore / median(jokeScore of all non-crowd-work jokes that night)`. If the median is 0, it's "n/a".
- `laughsPerMinute` = confirmed or certain laugh events ÷ set minutes. Uncertain events count only once confirmed.
- **Dead zone:** any stretch longer than **45 seconds** between laugh events, or from the start to the first laugh, during which speech is present. Report its start, duration and setup text.
- **Low confidence:** if `crowdSize < 8`, or the set has fewer than 3 laugh events, show the badge **"Low confidence, small room"** on the summary and every score.

### 7.5 Transcript script handling
- Display Roman script by default. A toggle switches to the original script.
- If the provider returns Devanagari and `TRANSLITERATE=true` with a Bodhan key set, call Bodhan transliteration (Devanagari to Latin) and store it as `textRoman`. Never translate.
- Pass a vocabulary list (venue, joke titles, the user's fixed words) as a prompt or hint wherever the provider supports it (Groq `prompt`, Sarvam hints if available — *verify*).

## 8. Failure handling (each case must be implemented)

| Situation | Detection | Behaviour |
|---|---|---|
| Mic permission denied | `getUserMedia` error | A full-screen explainer showing how to allow the mic in Chrome. The demo set stays usable |
| Noisy room | baseline ≥ −40 dBFS | "Room: noisy" chip. Thresholds stay relative to the baseline |
| Phone too far | speech-level RMS < baseline + 6 dB for the first 30 s | Banner "Phone door hai, paas rakho" |
| Clipping | > 1% of samples at > 0.99 over 5 s | Banner "Too loud, phone mic se door karo" |
| Bar noise mistaken for laughs | dB gate + score threshold | Uncertain laughs drawn dotted. Voice confirm/reject |
| Tiny crowd | crowd < 8 or < 3 laugh events | "Low confidence, small room" on every score |
| Hinglish or mixed script | provider output | Roman display via transliteration. Original-script toggle |
| Misheard words | low-confidence words, or user correction | Grey underline. Tap and speak the fix. Saved to vocabulary |
| Misheard command | no regex match, low LLM confidence | Two-option buttons, or the help line. Destructive actions always confirm |
| Web Speech unsupported (non-Chrome) | `!('webkitSpeechRecognition' in window)` | Show a text box for commands, with the banner "Voice commands need Chrome" |
| API key not set | `/api/health` | Chip "key not set". That step is skipped and the rest of the report still renders |
| Provider 429 / 5xx | HTTP status | Retry with `retry-after`, up to 3 times. Then mark the segment "untranscribed" and continue |
| Offline | `navigator.onLine === false`, or fetch fails | Save the set with status `pending`, show "Processing when online", and process automatically on the `online` event |
| Tab closed or crash mid-set | IndexedDB chunks exist with no `stoppedAt` | On next load: "Last set recover karein?" Then rebuild the blob from the chunks |

## 9. External services

**Verify every endpoint and field against the live docs before coding.**

| Purpose | Provider | Docs | Notes |
|---|---|---|---|
| Speech-to-text (default) | Bodhan `indic-transcribe` | https://console.bodhan.ai/api-docs/#speech-to-text-api | `POST https://api.bodhan.ai/v1/audio/transcriptions`, multipart `file`, `model=indic-transcribe`, `language=hi`. ≤ 30 s per request. WAV/FLAC/OGG/MP3 only (WebM is refused with a 415). Response `{text}`. ₹0.10 per minute. ₹10 free credit |
| Transliteration | Bodhan `indic-transliterate` | same docs | `POST /transliterate`. Devanagari to Latin, without translating |
| Text-to-speech (debrief) | Bodhan `indic-speak` | same docs | `POST /v1/audio/speech`, JSON `{model, input, voice, instructions:"{\"lang\":\"hi\",\"style\":\"happy\"}"}`. Returns WAV at 24 kHz. Keep each request to 1–2 sentences, so split the debrief by sentence |
| Speech-to-text (alternative) | Sarvam (Saaras v3) | https://docs.sarvam.ai | Has a code-mix mode. *Verify* the REST limits and request format |
| Speech-to-text (fallback) | Groq Whisper | https://console.groq.com/docs/speech-to-text | OpenAI-compatible, `whisper-large-v3`, `response_format=verbose_json`, `prompt` for the Hinglish hint, 25 MB limit on the free tier |
| LLM (segmentation, commands) | Groq | https://console.groq.com/docs/models | Choose a current free Llama model. *Verify* the model ID |
| Browser speech recognition | Web Speech API | MDN | `lang='hi-IN'`, `interimResults=false`. Chrome only |

## 10. Architecture

```
Browser (React PWA)
 ├─ Recorder: getUserMedia → MediaRecorder(webm/opus) → IndexedDB chunks
 ├─ Analyser: decode → 16 kHz → YAMNet (TF.js) → laugh events
 ├─ Chunker: pauses/laughs → ≤28 s WAV chunks → /api/transcribe
 ├─ Segmenter + metrics (shared/, runs in the browser)
 ├─ Voice: Web Speech (commands, setup) · TTS (Bodhan via /api/tts → speechSynthesis fallback)
 └─ Storage: Dexie (IndexedDB)
Server (Node 20 + Express, same container, port 3000)
 ├─ GET  /api/health      → { stt: {bodhan,sarvam,groq}, llm, tts }
 ├─ POST /api/transcribe  → multipart {file, offset, lang, vocab} → {text, textRoman?, provider}
 ├─ POST /api/segment     → {segments, laughs, heuristicJokes, meta} → {jokes} | 503 key_not_set
 ├─ POST /api/command     → {text, context} → {intent, args, confidence, alternatives[]}
 ├─ POST /api/tts         → {text, lang} → audio/wav | 503 key_not_set
 └─ serves client/dist
```

### Repo layout
```
thahaka/
  client/            Vite + React + TS + Tailwind
  server/            Express + TS
  shared/            pure TS logic + config + strings + types (+ *.test.ts)
  scripts/           fetch-yamnet.sh, build-demo.ts
  docs/              PRD.md, PLAN.md, WALKTHROUGH.md
  Dockerfile  docker-compose.yml  .env.example  README.md  CHANGELOG.md  CLAUDE.md
```

### Data model (Dexie)
```ts
Set     { id, createdAt, venue?, area?, crowdSize?, languages[], durationSec,
          roomBaselineDb, status: 'recording'|'pending'|'analysing'|'ready'|'error',
          sttProvider?, isDemo }
Chunk   { setId, seq, blob }                 // raw recording chunks
Laugh   { id, setId, start, end, peakDbAboveRoom, meanScore,
          kind:'laugh'|'applause', uncertain, confirmed: boolean|null }
Segment { id, setId, start, end, text, textRoman?, status:'ok'|'untranscribed'|'skipped' }
Joke    { id, setId, index, title, start, end, setupText, punchlineText,
          laughIds[], score, roomRelative, strength, isCrowdWork, tags[], notes[], matchKey }
Vocab   { term, addedAt }
```

## 11. Configuration (`.env.example`)
```
PORT=3000
STT_PROVIDER=bodhan          # bodhan | sarvam | groq
BODHAN_API_KEY=
SARVAM_API_KEY=
GROQ_API_KEY=
LLM_MODEL=                   # a current free Groq Llama model id (verify)
TTS_PROVIDER=bodhan          # bodhan | browser
BODHAN_TTS_VOICE=            # pick from Bodhan docs
TRANSLITERATE=true
```
`docker-compose.yml` passes each variable as `${VAR:-}`, so a missing `.env` never fails.

## 12. Hackathon compliance checklist (must all be true before submit)
- [ ] Public GitHub repo
- [ ] `docker-compose.yml` exposes `3000:3000`, and opening it shows the app (not a default page)
- [ ] Starts and shows the main screen with **no `.env` and no keys**. Key-dependent features say "key not set"
- [ ] `.env.example` lists every variable with placeholders. No real keys anywhere in git history
- [ ] ≥ 300 lines of our own code written during the hackathon (we'll have far more)
- [ ] End users give input **by voice** (setup, commands, the set itself)
- [ ] YouTube demo, public or unlisted, **≤ 3:00**
- [ ] Pitch deck PDF, ≤ 30 pages and ≤ 10 MB, with **all key points as text**: problem and solution, users and their numbers, dependencies and their cost or availability risk, launch plan
- [ ] Live link (optional bonus) works until 2 Dec
- [ ] Friend test: a fresh clone on a different machine, then `docker compose up` works

## 13. Demo data and consent
- The demo set must come from a **consented** recording: the builder's own set, or a performer who gave written permission (a DM screenshot is enough).
- Do not use clips from commercial specials or famous comedians' videos.
- `scripts/build-demo.ts` processes `demo-src/*.webm|wav` (git-ignored) and writes `client/public/demo/demo-set.json` plus a compressed `demo-set.ogg`. Both are committed.
- Until real audio exists, use a clearly labelled placeholder JSON ("Sample data").

## 14. Risks

| Risk | Mitigation |
|---|---|
| YAMNet misses laughs in noisy phone recordings | Tested first, in Phase 2. Thresholds in config, uncertain laughs confirmed by voice, energy-only fallback flag |
| Hinglish transcription quality | A three-provider bake-off in Phase 3. Roman via transliteration. The transcript only labels jokes and doesn't drive scores |
| Bodhan free credit (₹10, ~100 min) runs out | Skip silent and laughter chunks. Switch to Sarvam or Groq with an env change |
| Web Speech accuracy on Hinglish | Regex accepts both scripts. Button disambiguation. A text-box fallback |
| Time | Phases are ordered by importance. *(stretch)* items get cut first |
