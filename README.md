# Thahaka · ठहाका

**A voice-first stand-up comedy set analyser.** Press record and perform. Thahaka listens to your set and the room's laughter, splits the set into jokes, and tells you out loud which jokes landed, where the set went dead, and whether a weak night was the joke's fault or the room's.

Built for the Scaler × Wispr Flow **"India Runs on Voice"** hackathon (Round 2). Spec: [`docs/PRD.md`](docs/PRD.md) · build plan: [`docs/PLAN.md`](docs/PLAN.md) · progress: [`docs/WALKTHROUGH.md`](docs/WALKTHROUGH.md) · status and next steps: [`docs/STATUS.md`](docs/STATUS.md).

## Quick start

**No keys needed.** The app starts with no `.env` file. The Home screen and the demo set work offline; each feature that needs a key shows "key not set".

### With Docker

```bash
git clone https://github.com/DewashishCodes/thahaka.git
cd thahaka
docker compose up --build
```

Open http://localhost:3000.

### With Node (20.19+)

```bash
npm install
npm run build
npm start          # production server on http://localhost:3000
```

For development with hot reload:

```bash
npm run dev        # API on :3000, Vite on http://localhost:5173 (proxies /api)
npm test           # vitest (105 tests)
```

## Adding keys

```bash
cp .env.example .env   # then fill in the keys you have and restart
```

`npm start` reads `.env` from the repo root if it exists. Docker passes the same variables through `docker-compose.yml`.

| Variable | Default | What it does |
|---|---|---|
| `PORT` | `3000` | Server port. Keep 3000 under Docker (the compose file maps 3000:3000) |
| `STT_PROVIDER` | `bodhan` | Speech-to-text: `bodhan`, `sarvam` or `groq` |
| `BODHAN_API_KEY` | — | Bodhan transcription, transliteration and TTS |
| `SARVAM_API_KEY` | — | Sarvam transcription (alternative) |
| `GROQ_API_KEY` | — | Groq Whisper (fallback STT) and the LLM for jokes and commands |
| `LLM_MODEL` | — | Groq model id for the LLM |
| `TTS_PROVIDER` | `bodhan` | Debrief voice: `bodhan`, or `browser` for the browser's own voice |
| `BODHAN_TTS_VOICE` | — | Bodhan voice name |
| `TRANSLITERATE` | `true` | Convert Devanagari transcripts to Roman script |

`GET /api/health` shows which providers are configured (never the keys).

## Transcription

Sets are cut into ≤ 28 s chunks at pauses and laugh starts, and chunks that are mostly laughter or silence are skipped. The rest are sent through the server (keys never reach the browser) to the provider in `STT_PROVIDER`:

| Provider | Model | Notes |
|---|---|---|
| Bodhan | `indic-transcribe` (hi) | Devanagari output → Roman via Bodhan transliteration |
| Sarvam | `saaras:v4`, `translit` mode | Roman output directly; vocabulary as keyterms |
| Groq | `whisper-large-v3` | Roman-Hinglish prompt plus vocabulary |

Compare them on your own set in **Lab → Compare providers**. With no key, the report still shows laughs, and the transcript reads "Transcript unavailable (key not set)".

## Laugh detection

Laughs are detected in the browser with Google's [YAMNet](https://www.kaggle.com/models/google/yamnet) (TF.js), vendored in `client/public/models/yamnet/` so it works offline with no keys. `scripts/fetch-yamnet.sh` refreshes it. Thresholds live in `shared/config.ts` and are tuned in the **Lab** (`/lab`): upload a recording, hand-label the real laughs, and read precision and recall.

## The demo set

The pinned **Demo set** works with no keys: its report is static JSON in `client/public/demo/`. To build it from a **consented** recording (your own set, or a performer's written OK):

1. `/lab` → upload the recording → **Save as a set**, and let the report finish (with keys).
2. On the report, **Export for demo**, then move the `*.thahaka.json` file into `demo-src/` (git-ignored).
3. `npm run build:demo -- --credit "Demo performer: <name>, used with permission"` (needs ffmpeg).

## Layout

```
client/   Vite + React + TypeScript + Tailwind (the PWA)
server/   Express + TypeScript (API + serves client/dist)
shared/   pure TS: config (every PRD number), strings, types, tested logic
scripts/  fetch-yamnet.sh, build-demo.ts
docs/     PRD, PLAN, WALKTHROUGH
```

## Licence

MIT
