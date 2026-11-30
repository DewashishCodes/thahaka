# Thahaka · ठहाका

**A voice-first stand-up comedy set analyser.** Press record and perform. Thahaka listens to your set and the room's laughter, splits the set into jokes, and tells you out loud which jokes landed, where the set went dead, and whether a weak night was the joke's fault or the room's.

Built for the Scaler × Wispr Flow **"India Runs on Voice"** hackathon (Round 2, theme: livelihoods and small business). Spec: [`docs/PRD.md`](docs/PRD.md) · build log: [`docs/WALKTHROUGH.md`](docs/WALKTHROUGH.md) · status: [`docs/STATUS.md`](docs/STATUS.md).

| Home and voice setup | Report and spoken debrief | Voice edits |
|---|---|---|
| ![Home](docs/screenshots/home.png) | ![Report](docs/screenshots/report.png) | ![Voice edits](docs/screenshots/voice-edits.png) |

## Why

India's open-mic scene runs on hundreds of shows a week, with crowds of 5–40 people in noisy cafés, mostly in Hinglish. A new comic's only feedback is a phone recording they rewatch for hours. Small, unpredictable rooms make one bad night feel like a bad joke, so good material gets cut and weak material survives.

## Features

- **Your language.** English by default, with Hindi (Devanagari) and Hinglish one tap away in the header. Screens, spoken prompts, the debrief voice and speech recognition all follow it, and voice commands are understood in all three whichever is shown.
- **The laugh heartbeat.** The report draws your set as a heartbeat: every laugh is a spike (taller = longer and louder), talking is a small wiggle, and a dead zone is a red flatline. Numbered pins sit on each joke's biggest laugh; tap one to hear it.
- **Voice setup.** Hold 🎤 and say *"Canvas Laugh Club, Bandra, around fifteen people, Hinglish set"* (or *"…pandrah log…"*). Thahaka says back *"Canvas, 15 people, Hinglish. Point the phone at the stage."* It understands digits, English, and Hindi number words 1–100 in Roman or Devanagari. Correct a field by voice ("crowd bees hai") or by tapping it.
- **Record built for noisy rooms.** A 10 s room check sets the noise baseline. Mic processing is turned off (it suppresses laughter). Banners warn "Phone door hai, paas rakho." and "Too loud, phone mic se door karo." Audio is saved in 5 s chunks, so a crash or refresh never loses a set. The set auto-stops after 90 s of silence, and the screen stays awake.
- **Laugh detection in the browser.** Google's YAMNet (TF.js, bundled, works offline) finds laughter and applause, gated by dB above the room's baseline. Unsure laughs are drawn dotted, and you confirm them by voice.
- **Hinglish transcript.** Chunks are cut at pauses and laugh starts (≤ 28 s). Mostly-laughter chunks are skipped, which saves credits. Transcripts are shown in Roman script, with an original-script toggle.
- **Jokes, scores and "bad joke or bad room?".** Every laugh ends a joke. The split is refined by an LLM when a key is set. Each joke gets Chuckle / Laugh / Big, a score, and a **room-relative score** (the joke against tonight's median joke). Dead zones (> 45 s talking without a laugh) are shaded red. With a crowd under 8, or fewer than 3 laughs, every score says "Low confidence, small room".
- **Spoken debrief** within a minute of STOP: *"5 jokes, 2.4 laughs per minute. Sabse bada laugh: Mummy ko lagta hai, 5 seconds. Dead zone 2:05 pe, 62 seconds bina laugh."* ▶ Replay any time.
- **Voice edits.** Hold 🎤 on the report and speak, in Roman or Devanagari:

  | Say | It does |
  |---|---|
  | "Joke 3 ka naam auto wala rakho" | Rename |
  | "Five aur six ek hi joke hai" → "haan" | Merge (always asks first) |
  | "Joke 7 ko rewrite tag karo" | Tag: rewrite / keep / cut / new |
  | "Joke 2 note: second line cut karna hai" | Note |
  | "Joke 4 wala laugh real tha" / "fake tha" | Confirm or reject unsure laughs, then rescore |
  | ✎ Word fix → tap a word → "Galat hai, chai-wala bola tha" | Fix the word and add it to the vocabulary |
  | "Debrief dobara sunao" | Replay the debrief |
  | "Joke 9 hatao" → "haan" | Delete (always asks first) |

  The regex grammar runs first, with no key needed. Then the LLM (Groq) handles free-form phrasing. Two close readings show as two buttons, and anything else gets *"Samjha nahi. Bolo jaise: 'joke 3 ka naam … rakho'."* Every edit can be undone for 10 s.
- **Offline-friendly PWA.** Installable from Chrome. After the first visit the app shell, the demo and the YAMNet model are cached, so it opens offline. A set stopped offline shows "Processing when online" and is analysed by itself when the network returns.
- **Works with zero keys.** The demo set, laugh detection, the heuristic joke split, metrics, the browser-voice debrief and the regex voice commands all run without any API key. Each key-dependent step shows "key not set" and the rest still renders.
- **Your data stays on your phone.** Sets live in the browser (IndexedDB). The server only relays chunks to the provider you chose, and keys never reach the browser.

## Quick start

**No keys needed.** The app starts with no `.env` file.

### With Docker

```bash
git clone https://github.com/DewashishCodes/thahaka.git
cd thahaka
docker compose up --build
```

Open http://localhost:3000 in **Chrome** (voice input uses Chrome's Web Speech API; other browsers get a text box).

### With Node (20.19+)

```bash
npm install
npm run build
npm start          # http://localhost:3000
```

```bash
npm run dev        # hot reload: API on :3000, Vite on http://localhost:5173
npm test           # vitest: 221 unit tests, every provider call mocked
```

The microphone needs `localhost` or HTTPS. To try it on a phone, use the live link, https://thahaka.dewashish-lambore.workers.dev, or an HTTPS tunnel.

## Keys and settings

```bash
cp .env.example .env   # fill in what you have, then restart
```

`npm start` reads `.env` from the repo root. `docker compose` passes the same variables through, each defaulting to empty.

| Variable | Default | What it does |
|---|---|---|
| `PORT` | `3000` | Server port. Keep 3000 under Docker (compose maps 3000:3000) |
| `STT_PROVIDER` | `bodhan` | Speech-to-text: `bodhan`, `sarvam` or `groq` |
| `BODHAN_API_KEY` | — | Bodhan transcription (`indic-transcribe`) |
| `BODHAN_TTS_API_KEY` | `BODHAN_API_KEY` | Bodhan debrief voice (`indic-speak`). Bodhan keys are scoped to one model |
| `BODHAN_TRANSLITERATE_API_KEY` | `BODHAN_API_KEY` | Bodhan Devanagari → Roman (`indic-transliterate`) |
| `SARVAM_API_KEY` | — | Sarvam transcription (alternative; supported but untested) |
| `GROQ_API_KEY` | — | Groq Whisper (fallback STT) and the LLM for joke splits and voice commands |
| `LLM_MODEL` | `openai/gpt-oss-20b` | Groq chat model id |
| `TTS_PROVIDER` | `bodhan` | Debrief voice: `bodhan`, or `browser` for the browser's own voice |
| `BODHAN_TTS_VOICE` | `Kavya` | Bodhan voice: Kavya, Suhani or Amit |
| `TRANSLITERATE` | `true` | Convert Devanagari transcripts to Roman script (Bodhan) |

`GET /api/health` shows which providers are configured (never the keys themselves).

## Providers, and why

| Job | Provider | Why | Without a key |
|---|---|---|---|
| Transcription (default) | **Bodhan** `indic-transcribe` | Built for Indian languages and accents; ₹0.10/min; 30 s requests fit our ≤ 28 s chunks | "Transcript unavailable (key not set)"; laughs, scores and dead zones still work |
| Roman script | **Bodhan** `/transliterate` | Devanagari → Latin without translating, so the comic's words stay theirs | Original script shown |
| Debrief voice | **Bodhan** `indic-speak` | A natural Hindi voice (style "happy") | Browser `speechSynthesis` (hi-IN, then en-IN) |
| Transcription (alt) | **Sarvam** `saaras:v4`, translit mode | Code-mix aware, gives Roman directly, takes vocabulary hints. **Supported but untested** (no key was available) | "key not set" |
| Transcription (fallback) | **Groq** `whisper-large-v3` | Fast and cheap; a Roman-Hinglish prompt carries the vocabulary | "key not set" |
| Joke split, voice commands | **Groq** `openai/gpt-oss-20b` | Free tier, JSON mode; every answer is checked with zod and must not invent laughs | Heuristic split; regex commands |
| Laughs | **YAMNet** (in the browser) | Runs offline on the phone, no key, no upload of the whole set | — |
| Voice input | **Web Speech API** (hi-IN) | Free, on-device in Chrome, handles Hinglish in both scripts | Text box + "Voice commands need Chrome" |

Compare the speech-to-text providers on your own set in **Lab → Compare providers**.

## How it handles noise and Hinglish

Full details: [PRD §7–8](docs/PRD.md#7-analysis-specification).

**Noise**
- A **10 s room check** measures the room's baseline in dBFS. Every threshold is relative to that baseline, so a loud bar and a quiet café are judged fairly. The room shows "Room: OK" or "Room: noisy".
- The browser's echo cancellation, noise suppression and auto-gain are **off**: they are tuned for calls and treat laughter as noise.
- A frame counts as laughter only if YAMNet scores it ≥ 0.6 **and** it is ≥ 6 dB above the room. Scores of 0.4–0.6 become **uncertain** laughs, drawn dotted, which you confirm or reject by voice (*"Joke 4 wala laugh fake tha"*). Scores are then recomputed.
- Frames are merged into events (gaps < 0.5 s), and blips under 0.5 s are dropped. Applause counts as a Big laugh.
- **Room-relative score** = this joke ÷ tonight's median joke, so a joke is judged against the room it played to. Tiny crowds (< 8) or nights with < 3 laughs carry "Low confidence, small room" on every score.
- If YAMNet can't load, an energy-only detector takes over, marking all its laughs as uncertain.

**Hinglish**
- Transcription chunks are cut at pauses and laugh starts, so a punchline never shares a chunk with its own laugh. Chunks that are > 70% laughter or silence are not sent at all.
- Bodhan returns Hindi in Devanagari. Bodhan transliteration turns it into **Roman script without translating**. An "Original script" toggle shows what the provider returned.
- Your venue, past joke titles and every word you fix by voice become a **vocabulary list** sent as a hint (Groq prompt, Sarvam keyterms) on the next transcription.
- Voice commands accept **both scripts and both number systems**: "Joke 3 ka naam auto wala rakho", "जोक 3 का नाम ऑटो वाला रखो", "five aur six", "पांच और छह", "teesre joke". Words from either script map to one Roman vocabulary, and titles and notes keep exactly what you said.

## Layout

```
client/   Vite + React + TypeScript + Tailwind (the PWA)
server/   Express + TypeScript: /api/health, /transcribe, /segment, /command, /tts; serves client/dist
shared/   pure TypeScript with tests: config (every PRD number), strings, types, laughs, chunker,
          segmenter, metrics, numbers, setup parser, command grammar, debrief
scripts/  fetch-yamnet.sh, build-demo.ts, e2e/ (headless-Chrome checks)
docs/     PRD, PLAN, WALKTHROUGH, STATUS, DEPLOY, DECK, VIDEO_SCRIPT
```

## The demo set

The pinned **Demo set** works with no keys: its report is static JSON in `client/public/demo/`. It is currently clearly labelled **Sample data**. To build it from a **consented** recording (your own set, or a performer's written OK):

1. `/lab` → upload the recording → **Save as a set**, and let the report finish (with keys).
2. On the report, **Export for demo**, then move the `*.thahaka.json` file into `demo-src/` (git-ignored).
3. `npm run build:demo -- --credit "Demo performer: <name>, used with permission"` (needs ffmpeg).

## Licence

MIT
