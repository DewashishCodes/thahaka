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
