# Thahaka: handoff

_Last updated: Mon 30 Nov 2026, ~02:00 IST. Deadline: **Mon 30 Nov 2026, 11:59 pm IST**._

All code is on `origin/main`. 221 unit tests pass and `npm run build` is green. **Nothing was deployed, uploaded, made public or tagged v1.0.0**: those are your steps, listed below.

## 1. Done, per phase

| Phase | Tag | Status | What works |
|---|---|---|---|
| 0 Skeleton | `phase-0` ✅ pushed | Done | No-keys start, Home, health chips, routes, Docker |
| 1 Recorder | `phase-1` ✅ pushed | Done | Room check, record, meter, banners, 90 s auto-stop, 5 s chunks, crash recovery |
| 2 Laughs | `phase-2` ✅ pushed | Done | YAMNet in the browser, laugh bars, Lab with sliders and hand labels, energy fallback |
| 3 Transcription | `phase-3` ✅ pushed | Done | Bodhan / Sarvam / Groq adapters, retry queue, transcript, Compare providers |
| 4 Report | `phase-4` ✅ pushed | Done | Joke split (heuristic + LLM), metrics, report, demo build script |
| **5 Voice layer** | `phase-5` ⚠ **local only** | **Done** (stretch `split`/`history` skipped) | Voice setup, spoken debrief + Replay, 8 voice-edit intents in Roman and Devanagari, LLM fallback, confirmations, two-option buttons, help line, 10 s undo, word fix, help sheet |
| **7 Ship (prep)** | `phase-7` ⚠ **local only** | Prep done; deploy/video/deck PDF are yours | Docker verified, `render.yaml` + `docs/DEPLOY.md`, final README with screenshots, `docs/DECK.md`, `docs/VIDEO_SCRIPT.md` (2:45), secrets scan clean |
| **6 Robustness** | `phase-6` ⚠ **local only** | Non-stretch done; joke history skipped | Offline queue, retry untranscribed, noisy/small-crowd badges, crowd editor, PWA (offline shell + YAMNet), a11y (axe 0 violations), Lighthouse perf 95 |

Since then: the **laugh heartbeat UI**, the Grin logo and an **English / हिन्दी / Hinglish** switcher (English default). See the last WALKTHROUGH section.

Details, numbers and commit lists: [`WALKTHROUGH.md`](WALKTHROUGH.md).

### ⚠ The phase-5/6/7 tags didn't reach GitHub
This session's git proxy refused tag pushes (HTTP 403); branch pushes worked. The tags only existed in the cloud container. Recreate and push them from your machine:

```bash
git fetch origin && git checkout main && git pull
```
```bash
git tag phase-5 0b0446da33f2ef8ad22d865952c105dd6e3c88b1
```
```bash
git tag phase-7 3d216bbe0c78280feb650bbe84ac148ad2f112d3
```
```bash
git tag phase-6 67ef158ac1f3442f48098216aa606ba8642a2808
```
```bash
git push origin phase-5 phase-6 phase-7
```

## 2. Real API calls made this session

| Provider | Calls | Result |
|---|---|---|
| **Groq** | **2** | `POST /api/command` (curl + browser UI). Both worked: "teesre joke ko keep wala tag de do yaar" → `tag {joke 3, keep}`, confidence 0.95. **The Groq key in the dev shell works now** (it gave 401 on Sat). |
| **Bodhan** | **2** | `indic-speak` TTS (direct + via the app). Both **403 `key_model_access_denied`: "This key can only access models=['indic-transcribe']"**. The app fell back to the browser voice, as designed. |
| **Sarvam** | **0** | No key. Supported but untested. |

No loops, retries or batch runs. All unit tests mock `fetch`.

## 3. What couldn't be verified, and how to check each

### a. Bodhan TTS (the debrief in Bodhan's voice)
The request matches the docs, but this key isn't allowed `indic-speak`.
1. Bodhan keys are scoped to one model, so make a new key for **indic-speak** and put it in `BODHAN_TTS_API_KEY` (optionally another for **indic-transliterate** in `BODHAN_TRANSLITERATE_API_KEY`). Keep `BODHAN_API_KEY` for `indic-transcribe`.
2. `npm run build && npm start`, open `/set/demo`, press **▶ Replay**. The line above the debrief should read "Debrief · Bodhan voice". If it says "browser voice", check the server log for `[tts]`.

### b. Real microphone + Chrome speech recognition (the "8 of 10 commands" acceptance)
Headless Chrome has no speech service, so voice was tested through the typed path only (20/20 pass).
1. Chrome on a laptop → http://localhost:3000.
2. Home: hold **🎤 Venue, crowd batao** → "Canvas Laugh Club, Bandra, around pandrah log, Hinglish set" → you hear "Canvas, 15 log, Hinglish. Phone ko stage ki taraf rakho."
3. Demo set → hold 🎤 at the bottom → say the 10 lines below. Count how many work first time (target ≥ 8):
   "Joke 3 ka naam auto wala rakho" · "Four aur five ek hi joke hai" → "haan" · Undo · "Joke 2 ko rewrite tag karo" · "Joke 2 note: second line cut karna hai" · "Joke 4 wala laugh real tha" · "Debrief dobara sunao" · "Joke 5 hatao" → "nahi" · "Kuch bhi random" (help line) · ✎ Word fix → tap a word → "Galat hai, chai-wala bola tha".
4. If a phrase fails, the screen shows what Chrome heard ("Suna: …"). Send me that text and it can be added to `shared/commands.ts`.

### c. Phone over HTTPS
Needs the live link (§4 step 3). Then do §3b on the phone, and record 30 s → STOP → hear the debrief.

### d. Docker on your machine (friend test)
Verified here: `docker compose up` with no `.env` serves the app on :3000, and the browser checks pass against the container. (This sandbox's TLS proxy needed a CA injected at build time; that's **not** in the repo.)
```bash
git clone https://github.com/DewashishCodes/thahaka.git thahaka-fresh && cd thahaka-fresh
```
```bash
docker compose up --build
```
Open http://localhost:3000. You should see the Home screen, "key not set" chips and a Demo set with a full report. Ideally do this on a second machine too.

### e. Sarvam
Supported (`saaras:v4`, translit mode, keyterms) but **never called**. To try it: put `SARVAM_API_KEY` in `.env` → Lab → Compare providers on a set. If it errors, set `STT_PROVIDER=bodhan` (the default) and leave it: the chip shows "key not set" with no key.

### f. Still open from earlier phases (need real recordings)
- Laugh thresholds on a real consented open-mic recording (target ≥ 80% recall and precision in `/lab`).
- A 5-min set ready within 60 s of STOP, and ≥ 70% joke-boundary agreement.
- **The demo set is still the "Sample data" placeholder.** With a consented recording: `/lab` → upload → Save as a set → Export for demo → move the file into `demo-src/` → `npm run build:demo -- --credit "Demo performer: <name>, used with permission"` → commit `client/public/demo/`.

## 4. Your remaining manual steps (in order)

1. **Push the tags** (§1 above).
2. **Keys:** add `BODHAN_TTS_API_KEY` (and optionally `BODHAN_TRANSLITERATE_API_KEY`) (§3a). Optional: `cp .env.example .env` for local runs.
3. **Make the repo public:** GitHub → Settings → General → Danger Zone → Change visibility (PRD §12).
4. **Deploy to Render:** follow [`docs/DEPLOY.md`](DEPLOY.md) (Blueprint from `render.yaml`, paste `BODHAN_API_KEY` and `GROQ_API_KEY`), then:
   ```bash
   curl https://<your-render-url>/api/health
   ```
5. **Phone test over HTTPS** on the live link (§3b and §3c).
6. **Friend test:** fresh clone + `docker compose up --build` with no `.env`, ideally on another machine (§3d).
7. **Record the video** from [`docs/VIDEO_SCRIPT.md`](VIDEO_SCRIPT.md) (≤ 2:45). The app is English by default now: either speak the English lines, or switch the header to Hinglish to use the script's Hinglish lines as written. Upload to YouTube as **Unlisted** and check it plays in incognito.
8. **Make the deck PDF** from [`docs/DECK.md`](DECK.md): one `##` per slide, every key point as real text (selectable), ≤ 30 pages, ≤ 10 MB. Add the screenshots from `docs/screenshots/`. Keep or replace the "(est.)" numbers.
9. (If time) replace the placeholder demo with a consented recording (§3f).
10. **Final release:** update `CHANGELOG.md` with a `[1.0.0]` section, then:
    ```bash
    git tag v1.0.0 && git push origin v1.0.0
    ```
11. **Submit** on the dashboard (repo URL, video, deck PDF, live link). Check the status reads "verified", not bounced back to draft.

## How to run

```bash
npm install
npm run build && npm start     # http://localhost:3000 (reads .env if present)
npm run dev                    # hot reload: http://localhost:5173
npm test                       # 221 unit tests, no network
docker compose up --build      # same app on :3000, no keys needed
```
Browser E2E checks: [`scripts/e2e/README.md`](../scripts/e2e/README.md) (`t14-voice`, `t15-offline` are new).

## Update: Bodhan keys (Mon 30 Nov, ~03:15 IST)

- **TTS works** with `BODHAN_TTS_API_KEY`: 1 real call, 200, 24 kHz mono WAV. The debrief will use Bodhan's voice wherever this key is set.
- **Transliteration is unverified:** with `BODHAN_TRANSLITERATE_API_KEY`, `POST https://api.bodhan.ai/transliterate` (exactly as the docs show) and `/v1/transliterate` both return **404 Not Found**. It looks like a Bodhan-side routing problem, not the key. Transcripts then stay in Devanagari (with the Original/Roman toggle hidden). Worth a message to Bodhan support; nothing to change in the app.
- Bodhan calls this session: 5 in total (2 × 403 old key, 1 × 200 TTS, 2 × 404 transliterate).
- App screens: `docs/screens/`.

## Readiness check (Mon 30 Nov, ~03:45 IST)

**End to end with real providers (verified this session):** Lab upload of a 2.7 s Hindi clip → laughs (YAMNet) → **Bodhan transcription** ("पाँच जोक्स एक लाफ पर मिनट") → **Roman via the Groq fallback** ("paanch jokes ek laf par minute"; Bodhan transliteration still 404s) → joke split → **debrief spoken in Bodhan's voice**. **Groq joke split** (`/api/segment`) and **Groq command parsing** (`/api/command`) verified with one call each. No browser errors.

**With no keys (verified):** fresh Docker image from the final tree, no `.env`: app on :3000, demo report, PWA files; browser checks 20/20 (voice) and 7/7 (offline). 243 unit tests, every provider mocked. Secrets scan: 0 hits for key-shaped strings or any of the 4 keys in all history.

**Fixed during this check:** Roman transcripts when Bodhan transliteration is down (Groq fallback); an AI split could pick a punchline after its own laugh.

**Real API calls, whole session:** Groq 4 · Bodhan 12 (TTS: 2 × 403 old key, 4 × 200; STT: 2 × 200; transliterate: 4 × 404) · Sarvam 0.

### Still needs a human (in order)
1. **Push the tags** (§1 above: phase-5/6/7 exist only in the cloud container).
2. **Real Chrome mic test** of voice setup + the 10 commands (headless Chrome can't do speech). Target ≥ 8/10.
3. **Make the repo public** → **deploy to Render** (`docs/DEPLOY.md`, add `BODHAN_TTS_API_KEY` too) → **phone test over HTTPS**. The live link must stay up **until 2 Dec**: use the Starter plan (no sleep) or an uptime monitor on `/api/health`, and check Bodhan credits daily (`docs/DEPLOY.md` → "Keeping it up until 2 Dec").
4. **Friend test:** fresh clone + `docker compose up --build` on another machine.
5. **Video** (`docs/VIDEO_SCRIPT.md`; say English lines or switch the app to Hinglish) and **deck PDF** (`docs/DECK.md`).
6. Optional but strong: replace the "Sample data" demo with a consented real set (`npm run build:demo`).
7. `git tag v1.0.0 && git push origin v1.0.0`, then **submit** and check it shows "verified".
8. Message Bodhan support about `/transliterate` returning 404.

## Live link: Cloudflare Workers (branch `deploy/cloudflare`)

The live link should be deployed from the **`deploy/cloudflare`** branch to Cloudflare Workers, which never sleep (no Render cold starts). `main` stays the Docker submission. Steps: `docs/DEPLOY-CLOUDFLARE.md` on that branch (dashboard → Workers & Pages → Import a repository → production branch `deploy/cloudflare`, build `npm ci && npm run build -w client`, deploy `npx wrangler deploy`, then add the 4 keys as Secrets). Verified locally in Cloudflare's runtime with real Bodhan transcription and TTS.

## Update: live link deployed (Mon 30 Nov 2026, ~13:00 IST)

- **Live:** https://thahaka.dewashish-lambore.workers.dev (Cloudflare Workers, deployed with `npx wrangler deploy` from `deploy/cloudflare`). `/api/health` → 200; pages, SPA fallback, YAMNet model and demo data serve.
- Tags `phase-5`, `phase-6`, `phase-7` are now on GitHub. The repo is public.
- Pushes to `deploy/cloudflare` do **not** auto-deploy (CLI deploy, no GitHub connection): redeploy with `npm run build -w client && npx wrangler deploy`.

## Docker verified (Mon 30 Nov 2026, ~22:15 IST)

Fresh `git clone` of `main` (16bf2d1), no `.env`, every key empty: `docker compose up --build` → image 229 MB, app on :3000.
- `/api/health` all false; `/api/transcribe`, `/api/segment`, `/api/command`, `/api/tts` → 503 `key_not_set`; unknown `/api/*` → 404; SPA routes, demo JSON + audio, YAMNet model and `sw.js` serve.
- Headless Chrome (fake mic): Home with 3 "key not set" chips and the demo card; demo report (6.0 laughs/min, best joke #4); demo audio seeks; a joke pin starts 8 s before its laugh; room check → START → countdown stage → recording with a live meter → STOP → own set analysed with the transcript showing "key not set". No page exceptions.
