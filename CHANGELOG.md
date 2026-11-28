# Changelog

All notable changes, one section per phase. Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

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
