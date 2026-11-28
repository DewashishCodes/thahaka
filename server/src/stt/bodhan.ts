import { PROVIDERS } from '@thahaka/shared/config';
import { postJson, type FetchFn, type SttProvider } from './provider';

const cfg = PROVIDERS.bodhan;

/** Bodhan indic-transcribe: multipart file/model/language, response {text}. No prompt/vocabulary field is documented. */
export const bodhan: SttProvider = {
  name: 'bodhan',
  keyEnv: 'BODHAN_API_KEY',
  async transcribe(wav, _opts, key, fetchFn = fetch) {
    const form = new FormData();
    form.append('file', wav, 'chunk.wav');
    form.append('model', cfg.model);
    form.append('language', cfg.language);
    const json = await postJson<{ text?: string }>(fetchFn, cfg.sttUrl, {
      headers: { Authorization: `Bearer ${key}` },
      body: form,
    });
    return { text: (json.text ?? '').trim(), roman: false };
  },
};

/** Devanagari -> Roman via Bodhan transliteration (never translates). */
export async function transliterateToRoman(text: string, key: string, fetchFn: FetchFn = fetch): Promise<string> {
  const json = await postJson<{ transliteration?: string; truncated?: boolean }>(fetchFn, cfg.transliterateUrl, {
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, language: cfg.language, script: 'roman' }),
  });
  if (!json.transliteration) throw new Error('Empty transliteration');
  if (json.truncated) console.warn('Bodhan transliteration was truncated');
  return json.transliteration.trim();
}
