import { z } from 'zod';
import { PROVIDERS } from '@thahaka/shared/config';
import { ProviderError, type FetchFn } from './stt/provider';
import { json, readJson, type Env } from './http';

const cfg = PROVIDERS.bodhan;

const TtsRequest = z.object({
  text: z.string().trim().min(1).max(cfg.ttsMaxChars),
  lang: z.enum(['hi', 'en']).default(cfg.ttsLang),
});

/** Voice from BODHAN_TTS_VOICE when it is a known voice (case-insensitive), else the default. */
export function ttsVoice(env: Env): string {
  const wanted = env.BODHAN_TTS_VOICE?.trim().toLowerCase();
  return cfg.ttsVoices.find((v) => v.toLowerCase() === wanted) ?? cfg.ttsDefaultVoice;
}

/** Bodhan indic-speak: one or two sentences -> WAV bytes. */
export async function bodhanSpeak(text: string, lang: string, voice: string, key: string, fetchFn: FetchFn = fetch): Promise<Uint8Array> {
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
  const audio = new Uint8Array(await res.arrayBuffer());
  if (audio.length < 44 || String.fromCharCode(...audio.subarray(0, 4)) !== 'RIFF')
    throw new ProviderError(502, 'TTS did not return WAV audio');
  return audio;
}

/**
 * POST /api/tts: {text, lang?} -> audio/wav. 503 key_not_set without a Bodhan key (or TTS_PROVIDER=browser);
 * any provider failure is a 502 and the browser speaks the text itself (PRD Step 6).
 */
export async function handleTts(req: Request, env: Env, fetchFn: FetchFn = fetch): Promise<Response> {
  // Bodhan keys are scoped to one model, so TTS has its own key; BODHAN_API_KEY works if it allows indic-speak.
  const key = env.BODHAN_TTS_API_KEY?.trim() || env.BODHAN_API_KEY?.trim();
  if (!key || env.TTS_PROVIDER?.trim().toLowerCase() === 'browser') return json(503, { error: 'key_not_set', provider: 'bodhan' });
  const parsed = TtsRequest.safeParse(await readJson(req, 16_000));
  if (!parsed.success) return json(400, { error: 'bad_request', detail: parsed.error.issues[0]?.message });
  try {
    const wav = await bodhanSpeak(parsed.data.text, parsed.data.lang, ttsVoice(env), key, fetchFn);
    return new Response(wav, { status: 200, headers: { 'content-type': 'audio/wav', 'cache-control': 'no-store' } });
  } catch (err) {
    const e = err as ProviderError;
    console.warn(`[tts] ${e.message}`);
    return json(e.status === 429 ? 429 : 502, { error: 'provider_error', provider: 'bodhan', detail: e.message });
  }
}
