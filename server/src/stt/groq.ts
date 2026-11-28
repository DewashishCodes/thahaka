import { PROVIDERS } from '@thahaka/shared/config';
import { postJson, type SttProvider } from './provider';

const cfg = PROVIDERS.groq;

/**
 * Whisper writes in the script of its prompt, so a Roman-Hinglish prompt nudges Roman output.
 * shortcut: no `language` is sent (auto-detect) because language=hi pushes Devanagari; revisit after the bake-off.
 */
export const HINGLISH_HINT =
  'Hinglish stand-up comedy set, Hindi words written in Roman script: yaar, matlab, bhai, accha, kya scene hai, ekdum, bas.';

export function groqPrompt(vocab: string[]): string {
  let prompt = HINGLISH_HINT;
  for (const term of vocab) {
    const next = `${prompt} ${term.trim()},`;
    if (next.length > cfg.maxPromptChars) break;
    prompt = next;
  }
  return prompt.replace(/,$/, '.');
}

/** Groq Whisper (OpenAI-compatible), verbose_json with the Hinglish prompt. */
export const groq: SttProvider = {
  name: 'groq',
  keyEnv: 'GROQ_API_KEY',
  async transcribe(wav, opts, key, fetchFn = fetch) {
    const form = new FormData();
    form.append('file', wav, 'chunk.wav');
    form.append('model', cfg.model);
    form.append('response_format', 'verbose_json');
    form.append('temperature', '0');
    form.append('prompt', groqPrompt(opts.vocab));
    const json = await postJson<{ text?: string }>(fetchFn, cfg.sttUrl, {
      headers: { Authorization: `Bearer ${key}` },
      body: form,
    });
    return { text: (json.text ?? '').trim(), roman: false };
  },
};
