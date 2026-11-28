import { PROVIDERS } from '@thahaka/shared/config';
import { postJson, type SttProvider } from './provider';

const cfg = PROVIDERS.sarvam;

/** Sarvam saaras:v4 in translit mode (Roman output). Vocabulary goes in `keyterms` (<= 50 terms, <= 64 chars). */
export const sarvam: SttProvider = {
  name: 'sarvam',
  keyEnv: 'SARVAM_API_KEY',
  async transcribe(wav, opts, key, fetchFn = fetch) {
    const form = new FormData();
    form.append('file', wav, 'chunk.wav');
    form.append('model', cfg.model);
    form.append('mode', cfg.mode);
    form.append('language_code', cfg.language);
    const keyterms = opts.vocab
      .map((t) => t.trim())
      .filter((t) => t && t.length <= cfg.maxKeytermChars)
      .slice(0, cfg.maxKeyterms);
    if (keyterms.length) form.append('keyterms', JSON.stringify(keyterms));
    const json = await postJson<{ transcript?: string }>(fetchFn, cfg.sttUrl, {
      headers: { 'api-subscription-key': key },
      body: form,
    });
    return { text: (json.transcript ?? '').trim(), roman: true };
  },
};
