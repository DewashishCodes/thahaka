# Deploying the live link

> **Recommended: Cloudflare Workers, which never sleep.** Use the `deploy/cloudflare` branch and follow [`DEPLOY-CLOUDFLARE.md`](DEPLOY-CLOUDFLARE.md). Render (below) is the alternative.

## Render

**Not deployed yet.** These are the steps for the owner. Nothing here has been run.

The app is one Docker container: Express serves the API and the built PWA. Render gives HTTPS, which phones need for the microphone.

## Option A: Blueprint (uses `render.yaml`)

1. Push `main` to GitHub (already done) and make sure the repo is **public** (PRD §12).
2. Go to https://dashboard.render.com → **New** → **Blueprint**.
3. Connect GitHub and pick `DewashishCodes/thahaka`. Render reads `render.yaml` and shows one web service, `thahaka` (Docker, free plan).
4. It asks for the `sync: false` variables. Paste `BODHAN_API_KEY` and `GROQ_API_KEY`. Leave `SARVAM_API_KEY` empty (no key; the app shows "key not set").
5. **Apply**. The first build takes about 4–6 minutes (`npm ci` + Vite + esbuild).
6. When it says **Live**, open `https://thahaka.onrender.com` (or the URL Render shows) and check:
   ```bash
   curl https://<your-url>/api/health
   ```
   Expect `{"stt":{"bodhan":true,"sarvam":false,"groq":true},"llm":true,"tts":true,"sttDefault":"bodhan"}`.

## Option B: by hand

1. Render → **New** → **Web Service** → pick the repo.
2. Runtime **Docker**, branch `main`, instance type **Free**, health check path `/api/health`.
3. Environment: `BODHAN_API_KEY`, `GROQ_API_KEY`, `STT_PROVIDER=bodhan`, `TTS_PROVIDER=bodhan`, `TRANSLITERATE=true`, `LLM_MODEL=openai/gpt-oss-20b`. Don't set `PORT`: Render sets it and the server reads it.
4. **Create Web Service**.

## After it's live

- **Phone test:** open the URL in Chrome on Android → allow the mic → voice setup on Home → record 30 s → STOP → the debrief is spoken. Then hold 🎤 on the report and say "Joke 1 ka naam test rakho".
- Free instances **sleep after 15 minutes idle**; the first request then takes ~30–60 s. Open the link a minute before judging or recording the video.
- The link must keep working until **2 Dec** (PRD §12). Don't delete the service or rotate the keys before then.
- Each visitor's sets live in their own browser (IndexedDB). Nothing is stored on the server.

## Railway (alternative)

`railway init` → `railway up` from the repo root uses the same `Dockerfile`. Set the same variables with `railway variables --set KEY=value`, then **Settings → Networking → Generate domain**.

## Credits

Every visitor who records a set spends your Bodhan and Groq credits (transcription ≈ ₹0.10/min on Bodhan; the LLM split and command parsing on Groq). If credits run low, set `STT_PROVIDER=groq`, or remove a key: that step then shows "key not set" and the rest of the report still works.

## Keeping it up until 2 Dec (hackathon rule)

The live link must work until **2 Dec 2026**. Three things can take it down:

**1. Render's free plan sleeps.** After 15 minutes without visitors the service stops, and the next visitor waits about a minute while it starts. A judge may read that as "down". Pick one:
- **Recommended: Starter plan for these 3 days.** Render dashboard → the `thahaka` service → **Settings → Instance type → Starter**. It never sleeps. It is billed by the second, so 3 days costs very little; switch back to Free or delete the service after 2 Dec.
- **Free plan + an uptime monitor.** A free monitor (UptimeRobot, Better Stack or cron-job.org) that requests `https://<your-url>/api/health` every 10 minutes keeps it awake and emails you if it ever fails. `/api/health` never calls a provider, so pings cost no credits. One always-on free service fits inside Render's 750 free hours a month.

Either way, set up the monitor: it is also your alarm if anything breaks.

**2. Provider credits run out.** Every set a judge records spends credits: Bodhan transcription (≈ ₹0.10/min, laughter and silence are skipped), Bodhan TTS for the debrief, and Groq for the joke split, commands and the Roman fallback (free tier, rate-limited).
- Before submitting, top up Bodhan or check the balance in the Bodhan console, and check it once a day until 2 Dec.
- If a provider runs out, **the app keeps working**: the transcript shows "(untranscribed)" or "Transcript unavailable", the debrief falls back to the browser voice, the joke split falls back to the heuristic, and voice commands use the built-in grammar. Laughs, scores, dead zones and the demo set never need a key.
- In an emergency, switch transcription to Groq in Render → Environment: `STT_PROVIDER=groq`, then **Save** (the service restarts).

**3. Keys or settings change.** Don't rotate or delete the Bodhan and Groq keys, don't delete the Render service, and keep the GitHub repo public and the YouTube video unlisted (not private) until after 2 Dec.

### Checklist after deploying
- [ ] `https://<your-url>/api/health` shows `"stt":{"bodhan":true…}`, `"llm":true`, `"tts":true`.
- [ ] The Demo set opens on a phone; Play debrief speaks.
- [ ] Record 20 seconds on the phone: transcript and debrief arrive.
- [ ] Instance type is Starter, or an uptime monitor pings `/api/health` every 10 minutes.
- [ ] Bodhan credit balance checked.
