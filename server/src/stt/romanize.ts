import { LLM } from '@thahaka/shared/config';
import { postJson, type FetchFn } from './provider';

/**
 * Devanagari -> Roman with the Groq LLM, used only when Bodhan transliteration is unavailable (PRD §7.5).
 * Transliterate, never translate: same words, Latin letters, Hinglish spelling as people type it.
 */
export async function romanizeWithLlm(text: string, key: string, model: string = LLM.defaultModel, fetchFn: FetchFn = fetch): Promise<string> {
  const json = await postJson<{ choices?: { message?: { content?: string } }[] }>(fetchFn, LLM.chatUrl, {
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      messages: [
        {
          role: 'user',
          content:
            'Transliterate this Hindi/Hinglish text from Devanagari into Roman script, the way Indians type Hinglish (e.g. "मम्मी को लगता है" -> "Mummy ko lagta hai"). ' +
            'Do NOT translate. Keep every word, its order, and any English words as English. Return only JSON: {"roman": string}.\n\n' +
            `Text: ${JSON.stringify(text)}`,
        },
      ],
      response_format: { type: 'json_object' },
      temperature: 0,
      max_completion_tokens: 1024,
      ...(model.startsWith('openai/gpt-oss') ? { reasoning_effort: 'low' } : {}),
    }),
  });
  let roman: unknown;
  try {
    roman = (JSON.parse(json.choices?.[0]?.message?.content ?? '') as { roman?: unknown }).roman;
  } catch {
    throw new Error('LLM did not return JSON');
  }
  if (typeof roman !== 'string' || !roman.trim() || /[ऀ-ॿ]/.test(roman)) throw new Error('LLM returned no Roman text');
  return roman.trim();
}
