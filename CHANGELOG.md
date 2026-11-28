# Changelog

All notable changes, one section per phase. Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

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
