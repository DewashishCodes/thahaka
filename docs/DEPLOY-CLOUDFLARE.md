# Live link on Cloudflare Workers (branch `deploy/cloudflare`)

**Deployed** (Mon 30 Nov 2026, from the terminal, Option B): https://thahaka.dewashish-lambore.workers.dev

- `main` is the hackathon submission: judges run `docker compose up` (unchanged).
- `deploy/cloudflare` is the same app plus a Cloudflare Worker entry, for the always-on live link. **Workers don't sleep**, so the link works instantly until 2 Dec and after.
- How it runs: Cloudflare serves the built app (`client/dist`, including the YAMNet model) as static files, with page routes falling back to `index.html`. Only `/api/*` runs in the Worker (`server/src/worker.ts`). The API code is shared with the Docker server (`server/src/api.ts`), so both behave the same.
- Verified locally in Cloudflare's runtime (`wrangler dev`, workerd): app, page routes, model files, `/api/health`, "key not set" without keys, and with keys a real Bodhan transcription (with the Roman fallback) and Bodhan TTS.

## Option A: from the Cloudflare dashboard (connect GitHub)

1. https://dash.cloudflare.com → **Workers & Pages** → **Create** → **Import a repository** (Workers, not Pages).
2. Connect GitHub and pick `DewashishCodes/thahaka`.
3. Settings:
   - **Project name:** `thahaka`
   - **Production branch:** `deploy/cloudflare`
   - **Build command:** `npm ci && npm run build -w client`
   - **Deploy command:** `npx wrangler deploy`
   - Root directory: `/` (default)
4. **Create and deploy.** The first build takes a few minutes.
5. Then **Settings → Variables and Secrets → Add**, type **Secret**, one each:
   `BODHAN_API_KEY`, `BODHAN_TTS_API_KEY`, `BODHAN_TRANSLITERATE_API_KEY`, `GROQ_API_KEY`.
   (`STT_PROVIDER`, `TTS_PROVIDER`, `TRANSLITERATE`, `LLM_MODEL` are already set in `wrangler.jsonc`.)
6. Open `https://thahaka.<your-subdomain>.workers.dev/api/health`. Expect `"bodhan":true`, `"groq":true`, `"llm":true`, `"tts":true`.

After this, every push to `deploy/cloudflare` redeploys by itself. Pushes to `main` don't.

## Option B: from your terminal

```bash
git fetch origin && git checkout deploy/cloudflare
```
```bash
npm ci && npm run build -w client
```
```bash
npx wrangler@4 login
```
```bash
npx wrangler@4 secret put BODHAN_API_KEY
```
(repeat for `BODHAN_TTS_API_KEY`, `BODHAN_TRANSLITERATE_API_KEY`, `GROQ_API_KEY`; it prompts for each value)
```bash
npx wrangler@4 deploy
```

## Keeping the branch up to date

If `main` changes later:
```bash
git checkout deploy/cloudflare && git merge main && git push
```

## Limits worth knowing

- **Free plan:** 100,000 requests a day and **10 ms of CPU per request**. Waiting for Bodhan or Groq doesn't count as CPU, and the heavy work (YAMNet, chunking, WAV encoding) runs in the visitor's browser, so requests should fit. If the dashboard ever shows "Exceeded CPU time limit", the Workers Paid plan ($5/month) raises it to 30 s.
- Each transcription upload is at most ~1 MB (a 28 s chunk); the Worker limit is 100 MB.
- Provider credits are still spent per set: check the Bodhan balance daily until 2 Dec (see `DEPLOY.md` → "Keeping it up until 2 Dec").
- Logs: dashboard → the Worker → **Logs** (observability is on in `wrangler.jsonc`).
