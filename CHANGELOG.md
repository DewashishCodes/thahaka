# Changelog

All notable changes, one section per phase. Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [1.0.0] — 2026-11-30

The hackathon release: everything from phases 0–7, plus the final UI, the real demo set and the live link.
Live: https://thahaka.dewashish-lambore.workers.dev · Video: https://youtu.be/BIru2LXQnxU · Run: `docker compose up --build`.

### Added
- **Set waveform** on the report (`shared/waveform.ts`): the recording as an audio waveform from its real peaks (or a stable stand-in), talking in ink, laughs in turmeric, dead air in tomato; legend, time range, playhead, joke pins. Replaces the heartbeat line.
- **One stage view from 3-2-1 to STOP**: the countdown already shows the live room waveform, the meter and the stop ring filling to start.
- **Stepped laugh meter**: 24 segments, Quiet / Chuckle / Laugh / Big! zones (`RECORDER.meterZones`), peak hold.
- Audio bars for the analysis loader and the Home hero; live mic waveform and words as you speak in voice input.
- **Demo set**: Pranit More's crowd-work clip, credited with a link to his channel (`build:demo --link-text/--link-url`). Laughs hand-marked because the clip is an edited upload; the card says so.
- Tapping a joke starts `PLAYBACK.leadInSec` (8 s) before its first laugh, never before the joke.
- **Live link on Cloudflare Workers** (`deploy/cloudflare` branch): static assets with SPA fallback, `/api/*` in a Worker sharing the Express handlers, keys as Worker secrets.
- README rewrite: banner, Docker command up front, demo video, UI tour, architecture/pipeline/voice/offline/data/deploy diagrams, API reference.

### Fixed
- Demo audio couldn't seek on the live link (Cloudflare assets ignore Range requests): it now plays from an in-memory blob.
- Compressed audio drew as a solid wall of bars: real peaks are scaled between the clip's floor and ceiling.
- A long demo credit overflowed the Home card.

### Verified
- `docker compose up --build` from a fresh clone of `main` with no `.env` and every key empty: image 229 MB; health, `key_not_set` on every provider route, demo report, audio seek, room check → record → STOP → analysed report in headless Chrome, no page exceptions.
- 249 unit tests, no network.

## [ui-heartbeat] — 2026-11-30

### Added
- Language switcher (English default, हिन्दी, Hinglish): screens, spoken prompts, debrief, TTS language and speech recognition follow it. Commands parse in all three, plus new English phrasings ("it should be …", "replay the debrief").
- The laugh heartbeat graph on the report (`shared/heartbeat.ts`): spikes for laughs, red flatline for dead zones, joke pins, playhead.
- Grin logo as app icon, favicon and header mark.
- Separate Bodhan keys: `BODHAN_TTS_API_KEY`, `BODHAN_TRANSLITERATE_API_KEY`.

### Changed
- New look: ink on paper, IBM Plex Sans/Mono, turmeric highlights, tomato only for dead zones; bold outlined cards with springy animations.

## [phase-6] — 2026-11-30

### Added
- Offline queue: sets stopped offline stay `pending` ("Processing when online") and are analysed on the `online` event or the next online load.
- "Dobara transcribe karo" for sets with untranscribed chunks.
- Home badges for noisy rooms, small crowds and pending sets; low-confidence badge and venue/crowd editor on the report.
- PWA: manifest, icons and a service worker that precaches the app shell, the demo set and the YAMNet model.
- Gzip responses and `robots.txt`.
- E2E `t15-offline`.

### Fixed
- Accessibility: ≥ 44 px tap targets, focus ring, reduced motion, Home heading, list semantics (axe: 0 violations).

## [phase-7] — 2026-11-30 (preparation; not deployed)

### Added
- `render.yaml` (Render Blueprint, free Docker web service) and `docs/DEPLOY.md`.
- Final README: screenshots, features, env table, providers and why, noise and Hinglish handling.
- `docs/DECK.md` (deck text) and `docs/VIDEO_SCRIPT.md` (2:45 shot list).

### Fixed
- Dockerfile fails right after `npm ci` if the install was incomplete (npm can crash and still exit 0).

### Verified
- `docker compose up` with no `.env` serves the app on :3000; secrets scan clean.

## [phase-5] — 2026-11-30

### Added
- `shared/numbers.ts`: digits, Devanagari digits, English and Hindi number words 1–100, ordinals.
- `shared/setupParser.ts` and the Home **voice setup**: venue, area, crowd and languages, spoken confirmation, corrections by voice or tap.
- `useSpeech` hold-to-talk (Web Speech, hi-IN) with a text-box fallback and the "Voice commands need Chrome" banner.
- `POST /api/tts` (Bodhan indic-speak, sentence by sentence) and the **spoken debrief** after analysis, with ▶ Replay and a browser `speechSynthesis` fallback (hi-IN, then en-IN).
- `shared/commands.ts`: the voice-edit grammar in Roman and Devanagari, yes/no, `toCommand`.
- `POST /api/command`: Groq LLM intent parsing (zod, top two candidates).
- Voice edits on the report: rename, merge (confirm), tag, note, laugh confirm/reject with rescoring, word fix (grows the vocabulary), replay, delete (confirm); two-option buttons, help line, 10 s undo, help sheet.
- E2E `t14-voice`.

## [phase-4] — 2026-11-28

### Added
- `shared/segmenter.ts`: PRD §7.3 heuristic joke split (tag laughs, punchline, setup, titles).
- `shared/metrics.ts`: laughScore, jokeScore, room-relative, laughs/min, dead zones, low confidence, `summarize()`.
- `POST /api/segment`: Groq LLM refinement (default `openai/gpt-oss-20b`, JSON mode, zod-validated; every laugh used exactly once; falls back to the heuristic).
- Analysis pipeline with the PRD Step 5 progress ticks; steps independent and resumable.
- The report: summary bar, transcript and timeline with dead zones, joke cards with strength, score, room-relative and the "Bad joke ya bad room?" explainer, uncertain and low-confidence markers.
- Lab "Save as a set" for uploaded recordings; "Export for demo" on reports; `npm run build:demo` (mandatory `--credit`, ffmpeg Opus).
- Past joke titles feed the transcription vocabulary.

### Fixed
- Energy-only mode no longer skips every chunk as laughter.

## [phase-3] — 2026-11-28

### Added
- `shared/chunker.ts`: laugh-start cuts, ≤ 28 s chunks at pauses, skips chunks > 70% laughter/silence.
- 16 kHz mono PCM16 WAV encoder (no library).
- Server STT providers verified against the live docs: Bodhan `indic-transcribe` + `/transliterate` to Roman, Sarvam `saaras:v4` translit with keyterms, Groq `whisper-large-v3` with a Hinglish prompt.
- `POST /api/transcribe`: WAV validation, 503 `key_not_set`, 429/5xx passthrough with Retry-After, non-retryable errors without it.
- Client queue (concurrency 2, Retry-After retries, max 3); untranscribed/skipped segments stored.
- Set page transcript timeline: Roman by default, original-script toggle, tap to seek, "Transcript unavailable (key not set)".
- Lab → Compare providers: first 2 minutes through every keyed provider, with time and ₹ estimate.
- `npm start` loads a repo-root `.env` if present.

### Changed
- Sarvam model is `saaras:v4` (the PRD named v3; the docs now mark v3 legacy).

## [phase-2] — 2026-11-28

### Added
- YAMNet TF.js model and class map vendored under `client/public/models/yamnet/` (`scripts/fetch-yamnet.sh`, Kaggle Models source; the old tfhub.dev links 404).
- `shared/laughs.ts`: PRD §7.1 frame classification behind the dB gate, event merging, uncertain/applause majority, strength bands, energy-only detector, precision/recall, and class lookup by display name.
- Browser analysis: decode to 16 kHz mono, sliced YAMNet inference (30 s slices on the 0.48 s hop grid, WebGL with CPU fallback), per-frame dBFS, automatic energy fallback.
- Dexie v2 `analyses` table (frames + waveform peaks per set).
- Set page auto-analyses after STOP, with progress, retry, laugh plot, tap-to-seek and a laugh list.
- `/lab`: upload or pick a set, live threshold sliders, zoom, hand-label mode with precision/recall, label export/import, config snippet.
- TF.js is lazy-loaded (Home bundle unchanged).

## [phase-1] — 2026-11-28

### Added
- Recorder: mic opened with echo cancellation, noise suppression and AGC off; MediaRecorder (webm/opus) writes a chunk to IndexedDB every 5 s.
- Room check: 10 s median-RMS baseline, "Room: OK / noisy" chip, live level bar, Skip (the first 10 s of the set become the baseline).
- Record screen: 3-2-1 beep countdown, dimmed full-screen timer, energy-only laugh meter, STOP, screen Wake Lock.
- Auto-stop after 90 s without speech-level audio; "Phone door hai" and "Too loud" banners.
- Crash recovery: "Last set recover karein?" on Home rebuilds the set from its chunks.
- Set page with playback (works around WebM's missing duration), date, duration, status and room chip.
- Mic denied / missing / unsupported explainer, with the demo set still reachable.
- `shared/audio.ts` (rmsDb, countClipped, median baseline, LevelTracker) with 12 unit tests.

### Fixed
- `/set/demo` no longer flashes "Set nahi mila" while the demo seeds on a first visit.

## [phase-0] — 2026-11-28

### Added
- npm-workspaces monorepo: `client/` (Vite + React 19 + strict TS + Tailwind v4), `server/` (Express 5 + TS, esbuild bundle), `shared/`.
- App shell with the Thahaka / ठहाका header and routes `/`, `/record`, `/set/:id`, `/lab`, `/joke/:key` (placeholders until their phase).
- `GET /api/health` → `{ stt:{bodhan,sarvam,groq}, llm, tts, sttDefault }`, from which env vars are set. Keys are never echoed.
- The server serves `client/dist` with an SPA fallback (refreshing `/set/demo` works). Unknown `/api/*` routes return a JSON 404.
- `shared/config.ts` (every PRD threshold), `shared/strings.ts` (PRD Hinglish strings and templates), `shared/types.ts` (PRD §10 data model).
- Dexie database with the PRD §10 tables, plus a `meta` row that tracks which demo bundle is seeded.
- Home screen: provider chips ("key not set" / "<Provider> ✓"), a Record button (disabled until Phase 1), a pinned Demo set card and a past-sets list.
- Placeholder demo bundle `client/public/demo/demo-set.json`, labelled "Sample data", seeded into IndexedDB on first visit.
- Root scripts: `npm run build`, `npm start`, `npm run dev` (hot reload) and `npm test` (vitest, 7 tests).
- Multi-stage `Dockerfile` (node:20-alpine), `docker-compose.yml` (`3000:3000`, every var `${VAR:-}`), `.dockerignore`, `.env.example`, README, MIT licence.

### Notes
- Pinned react-router v7, vitest v4 and concurrently v9, because their newest majors need Node 22 and the image is node:20.
