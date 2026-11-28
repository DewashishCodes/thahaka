# Thahaka: where things stand

_Last updated: Sat 28 Nov 2026, 23:55 IST. Deadline: Mon 30 Nov 2026, 11:59 pm IST (internal target Mon 6 pm)._

## Done (tagged and pushed)

| Phase | Tag | What works |
|---|---|---|
| 0 Skeleton | `phase-0` | Runs with no keys; Home, health chips, demo card, routes, Docker files (not yet run) |
| 1 Recorder | `phase-1` | Room check, record, meter, banners, 90 s auto-stop, 5 s chunks to IndexedDB, crash recovery, playback, mic help |
| 2 Laughs | `phase-2` | YAMNet in the browser (vendored), laugh bars, Lab with sliders and hand labels, energy fallback |
| 3 Transcription | `phase-3` | Chunker, WAV encoder, Bodhan / Sarvam / Groq adapters, `/api/transcribe`, retry queue, transcript, Compare providers |
| 4 Report | `phase-4` | Joke split (heuristic + Groq LLM), metrics, full report, progress ticks, build-demo |

Details, numbers and commit lists: [`WALKTHROUGH.md`](WALKTHROUGH.md). Spec: [`PRD.md`](PRD.md). Plan: [`PLAN.md`](PLAN.md).

## Next: Phase 5, the voice layer (PLAN.md)

Voice setup (venue, area, crowd in Hindi/English number words, languages), spoken debrief (Bodhan TTS → browser `speechSynthesis` fallback), voice edits (rename, merge, tag, note, confirm laugh, fix word, replay, delete) with the regex grammar in Roman and Devanagari, `/api/command` LLM parsing, confirmations, and 10 s undo.

Already verified for Phase 5: Bodhan TTS is `POST https://api.bodhan.ai/v1/audio/speech`, JSON `{model: "indic-speak", input, voice, instructions: "{\"lang\":\"hi\",\"style\":\"happy\"}"}`, returning 24 kHz mono WAV, one or two sentences per request. Hindi voices: Kavya, Suhani (female), Amit (male). `shared/metrics.ts` `summarize()` already gives everything the debrief template needs.

## Open acceptance items (need keys and/or real recordings)

- [ ] **Keys in `.env`** (see `.env.example`). The `GROQ_API_KEY` exported in the dev shell is **rejected by Groq (401)**. Replace it, and add Bodhan and/or Sarvam.
- [ ] **Real consented open-mic recording with laughter** (PRD §13): needed to tune laugh thresholds in `/lab` (target recall and precision ≥ 80%), judge joke boundaries (≥ 70% agreement), and time "ready within 60 s of STOP".
- [ ] **Provider bake-off:** Lab → Compare providers on a real set; pick `STT_PROVIDER` and record it in `.env.example` and WALKTHROUGH.
- [ ] **Replace the placeholder demo:** Lab → upload → Save as a set → Export for demo → `npm run build:demo -- --credit "Demo performer: X, used with permission"`.
- [ ] **Docker** (not installed yet): `docker compose up --build` with no `.env`; check Home, the demo report and a record round trip inside the container.
- [ ] **Phone test** over HTTPS (tunnel or the Phase 7 live link).
- [ ] Two nights of the same material, for joke history (Phase 6 stretch).

## How to run

```bash
npm install
npm run build && npm start     # http://localhost:3000 (reads .env if present)
npm run dev                    # hot reload: http://localhost:5173
npm test                       # 105 unit tests
```
Browser E2E checks: [`scripts/e2e/README.md`](../scripts/e2e/README.md).

## To resume with Claude Code

> Read CLAUDE.md, docs/STATUS.md, docs/PRD.md and docs/PLAN.md. Phase 4 is done. Start Phase 5. Same rules: small commits, acceptance checks (Node instead of Docker until I say Docker is installed), walkthrough, tag, push, summary, then stop.
