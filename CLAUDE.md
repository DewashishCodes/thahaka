# CLAUDE.md — Rules for building Thahaka

You are building **Thahaka**, a voice-first stand-up comedy set analyser, for the Scaler × Wispr Flow "India Runs on Voice" hackathon (Round 2).

- Product spec: `docs/PRD.md`. It is the source of truth for every behaviour and number.
- Build order: `docs/PLAN.md`. Work one phase at a time.

## Hard deadline
Submission closes **Mon 30 Nov 2026, 11:59 pm IST**. The plan aims to finish by **Mon 6 pm**. If a phase runs late, cut the items marked *(stretch)* first. Never cut the hackathon compliance items in PRD §12.

## How to work

1. **One phase at a time.** Do the tasks of the current phase in order. Do not start the next phase until the user says so.
2. **Stop at every phase gate.** At the end of each phase:
   - Run every check in that phase's "Acceptance" list.
   - Update `docs/WALKTHROUGH.md`, appending a section for the phase using the template in PLAN.md.
   - Update `CHANGELOG.md`.
   - Commit, tag `phase-N`, and push.
   - Print a short summary for the user with three parts: what's new, how to see it (exact commands and clicks), and known limits.
   - Then wait for the user's OK.
3. **Ask, don't guess, about external APIs.** Before writing any call to Bodhan, Sarvam or Groq, read their current docs (links in PRD §9) and confirm the endpoint, fields and limits. Where the PRD says *verify*, verify.
4. **The app must run with no keys.** Every feature that needs an API key must show a friendly "key not set" message and never crash. `docker compose up` must work with no `.env` file.

## Git rules: many small, real commits

- Commit after **every** task, or more often. A task usually means 2–6 commits. Aim for **15–30 commits per phase**.
- Use the Conventional Commits format: `feat(recorder): save audio chunks to IndexedDB every 5s`, `fix(laughs): merge events closer than 0.5s`, `test(metrics): cover room-relative score`, `docs(walkthrough): phase 2`, `chore(docker): multi-stage build`.
- Each commit must build and run. Don't make giant "WIP" commits, and don't make empty or fake commits.
- Push to `origin main` at least at the end of every phase. Pushing after every few commits is better.
- **Never commit** `.env`, API keys, real user recordings without consent, or `node_modules`.
- Tag the end of each phase: `git tag phase-N && git push --tags`.

## Code rules

- TypeScript everywhere, with strict mode on.
- Keep thresholds and constants in `shared/config.ts`, never as magic numbers inline. The PRD numbers are the defaults.
- Put pure logic (laugh event merging, chunking, segmentation, metrics, command grammar) in `shared/` with **vitest** unit tests.
- UI text is in Hinglish (Roman script) where the PRD gives a script. Use the PRD strings exactly.
- No secrets in the frontend bundle. Every provider call goes through the Express server.
- Prefer boring, well-known libraries. Don't add a dependency for something that takes 20 lines.
