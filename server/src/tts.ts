import express, { Router } from 'express';
import { z } from 'zod';
import { PROVIDERS } from '@thahaka/shared/config';
import { ProviderError, type FetchFn } from './stt/provider';

const cfg = PROVIDERS.bodhan;

const TtsRequest = z.object({
  text: z.string().trim().min(1).max(cfg.ttsMaxChars),
  lang: z.enum(['hi', 'en']).default(cfg.ttsLang),
});

/** Voice from BODHAN_TTS_VOICE when it is a known voice (case-insensitive), else the default. */
export function ttsVoice(env: NodeJS.ProcessEnv): string {
  const wanted = env.BODHAN_TTS_VOICE?.trim().toLowerCase();
  return cfg.ttsVoices.find((v) => v.toLowerCase() === wanted) ?? cfg.ttsDefaultVoice;
}

/** Bodhan indic-speak: one or two sentences -> WAV bytes. */
export async function bodhanSpeak(text: string, lang: string, voice: string, key: string, fetchFn: FetchFn = fetch): Promise<Buffer> {
  let res: Response;
  try {
    res = await fetchFn(cfg.ttsUrl, {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: cfg.ttsModel, input: text, voice, instructions: JSON.stringify({ lang, style: cfg.ttsStyle }) }),
      signal: AbortSignal.timeout(PROVIDERS.requestTimeoutMs),
    });
  } catch (err) {
    throw new ProviderError(504, `Request failed: ${(err as Error).message}`, PROVIDERS.defaultRetryAfterSec);
  }
  if (!res.ok) {
    const body = (await res.text().catch(() => '')).slice(0, 300);
    throw new ProviderError(res.status, `HTTP ${res.status}: ${body}`);
  }
  const audio = Buffer.from(await res.arrayBuffer());
  if (audio.length < 44 || audio.toString('ascii', 0, 4) !== 'RIFF') throw new ProviderError(502, 'TTS did not return WAV audio');
  return audio;
}

/**
 * POST /api/tts: {text, lang?} -> audio/wav. 503 key_not_set without a Bodhan key (or TTS_PROVIDER=browser);
 * any provider failure is a 502 and the browser speaks the text itself (PRD Step 6).
 */
export function ttsRouter(env: NodeJS.ProcessEnv = process.env, fetchFn: FetchFn = fetch): Router {
  const router = Router();
  router.post('/api/tts', express.json({ limit: '16kb' }), async (req, res) => {
    // Bodhan keys are scoped to one model, so TTS has its own key; BODHAN_API_KEY works if it allows indic-speak.
    const key = env.BODHAN_TTS_API_KEY?.trim() || env.BODHAN_API_KEY?.trim();
    if (!key || env.TTS_PROVIDER?.trim().toLowerCase() === 'browser') return void res.status(503).json({ error: 'key_not_set', provider: 'bodhan' });
    const parsed = TtsRequest.safeParse(req.body);
    if (!parsed.success) return void res.status(400).json({ error: 'bad_request', detail: parsed.error.issues[0]?.message });
    try {
      const wav = await bodhanSpeak(parsed.data.text, parsed.data.lang, ttsVoice(env), key, fetchFn);
      res.type('audio/wav').set('Cache-Control', 'no-store').send(wav);
    } catch (err) {
      const e = err as ProviderError;
      console.warn(`[tts] ${e.message}`);
      res.status(e.status === 429 ? 429 : 502).json({ error: 'provider_error', provider: 'bodhan', detail: e.message });
    }
  });
  return router;
}
