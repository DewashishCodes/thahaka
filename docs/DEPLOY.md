# Deploying the live link (Render, free)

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
