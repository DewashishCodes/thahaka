import { Router, type Response } from 'express';
import multer from 'multer';
import { PROVIDERS } from '@thahaka/shared/config';
import type { SttProviderName, TranscribeError, TranscribeResponse } from '@thahaka/shared/types';
import { bodhan, transliterateToRoman } from './stt/bodhan';
import { groq } from './stt/groq';
import { hasDevanagari, ProviderError, type FetchFn, type SttProvider } from './stt/provider';
import { romanizeWithLlm } from './stt/romanize';
import { sarvam } from './stt/sarvam';

export const STT: Record<SttProviderName, SttProvider> = { bodhan, sarvam, groq };

const MAX_VOCAB = 100;
const MAX_TERM_CHARS = 64;

const fail = (res: Response, status: number, body: TranscribeError, retryAfterSec?: number) => {
  if (retryAfterSec !== undefined) res.set('Retry-After', String(retryAfterSec));
  res.status(status).json(body);
};

/** A WAV starts with RIFF....WAVE; Bodhan refuses anything else (PRD §9). */
const isWav = (b: Buffer) => b.length > 44 && b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WAVE';

function parseVocab(raw: unknown): string[] {
  if (typeof raw !== 'string' || !raw) return [];
  try {
    const arr: unknown = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    return arr
      .filter((t): t is string => typeof t === 'string')
      .map((t) => t.trim().slice(0, MAX_TERM_CHARS))
      .filter(Boolean)
      .slice(0, MAX_VOCAB);
  } catch {
    return [];
  }
}

/**
 * POST /api/transcribe: multipart {file (WAV), provider?, vocab? (JSON array)} -> TranscribeResponse.
 * 503 key_not_set when the chosen provider has no key; 429/502 with Retry-After when a retry may help.
 */
export function transcribeRouter(env: NodeJS.ProcessEnv = process.env, fetchFn: FetchFn = fetch): Router {
  const router = Router();
  const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: PROVIDERS.maxUploadBytes, files: 1 } });

  router.post('/api/transcribe', (req, res, next) => {
    upload.single('file')(req, res, (err: unknown) => {
      if (err) return fail(res, 400, { error: 'bad_request', detail: (err as Error).message });
      next();
    });
  });

  router.post('/api/transcribe', async (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const requested = String(body.provider || env.STT_PROVIDER || 'bodhan')
      .trim()
      .toLowerCase();
    if (!(requested in STT)) return fail(res, 400, { error: 'bad_request', detail: `Unknown provider: ${requested}` });
    const provider = STT[requested as SttProviderName];
    const key = env[provider.keyEnv]?.trim();
    if (!key) return fail(res, 503, { error: 'key_not_set', provider: provider.name });
    if (!req.file || !isWav(req.file.buffer)) return fail(res, 400, { error: 'bad_request', detail: 'Expected a WAV file in "file"' });

    const t0 = Date.now();
    try {
      const wav = new Blob([new Uint8Array(req.file.buffer)], { type: 'audio/wav' });
      const result = await provider.transcribe(wav, { vocab: parseVocab(body.vocab) }, key, fetchFn);
      const out: TranscribeResponse = { text: result.text, provider: provider.name, ms: 0 };
      // Bodhan keys are scoped to one model: transliteration may have its own key.
      const bodhanKey = env.BODHAN_TRANSLITERATE_API_KEY?.trim() || env.BODHAN_API_KEY?.trim();
      const groqKey = env.GROQ_API_KEY?.trim();
      if (!result.roman && hasDevanagari(result.text) && env.TRANSLITERATE?.trim().toLowerCase() !== 'false') {
        // Best effort, Bodhan first, then the Groq LLM; the original script still displays if both fail.
        if (bodhanKey)
          out.textRoman = await transliterateToRoman(result.text, bodhanKey, fetchFn).catch((e: Error) => {
            console.warn(`Transliteration failed: ${e.message}`);
            return undefined;
          });
        if (!out.textRoman && groqKey)
          out.textRoman = await romanizeWithLlm(result.text, groqKey, env.LLM_MODEL?.trim() || undefined, fetchFn).catch((e: Error) => {
            console.warn(`LLM romanization failed: ${e.message}`);
            return undefined;
          });
      }
      out.ms = Date.now() - t0;
      res.json(out);
    } catch (err) {
      if (err instanceof ProviderError) {
        console.warn(`[${provider.name}] ${err.message}`);
        if (err.status === 429) return fail(res, 429, { error: 'rate_limited', provider: provider.name }, err.retryAfterSec);
        return fail(res, 502, { error: 'provider_error', provider: provider.name, detail: err.message }, err.retryAfterSec);
      }
      console.error(`[${provider.name}] unexpected`, err);
      fail(res, 502, { error: 'provider_error', provider: provider.name, detail: 'Unexpected provider response' });
    }
  });

  return router;
}
