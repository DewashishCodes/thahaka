import express, { Router } from 'express';
import { z } from 'zod';
import { INTENTS } from '@thahaka/shared/commands';
import { COMMANDS, LLM } from '@thahaka/shared/config';
import { postJson, ProviderError, type FetchFn } from './stt/provider';

const MAX_TEXT = 300;

export const CommandRequest = z.object({
  text: z.string().trim().min(1).max(MAX_TEXT),
  context: z
    .object({
      jokes: z.array(z.object({ index: z.number().int(), title: z.string().max(200) })).max(200).default([]),
      currentJoke: z.number().int().optional(),
      selectedWord: z.string().max(64).optional(),
    })
    .default({ jokes: [] }),
});
export type CommandRequest = z.infer<typeof CommandRequest>;

const Intent = z.enum(['none', ...INTENTS]);
const Args = z
  .object({
    joke: z.number().int().nullish(),
    a: z.number().int().nullish(),
    b: z.number().int().nullish(),
    title: z.string().max(200).nullish(),
    tag: z.string().max(20).nullish(),
    note: z.string().max(500).nullish(),
    real: z.boolean().nullish(),
    word: z.string().max(64).nullish(),
  })
  .partial()
  .default({})
  // The LLM sometimes writes null for unused fields; drop them.
  .transform((a) => Object.fromEntries(Object.entries(a).filter(([, v]) => v !== null && v !== undefined)));
const Option = z.object({ intent: Intent, args: Args, confidence: z.number().min(0).max(1) });
export const LlmCommand = z.object({ candidates: z.array(Option).min(1).max(5) });

export function buildCommandPrompt(req: CommandRequest): string {
  return [
    'You parse one voice command from a stand-up comedian editing the report of their set. They speak Hinglish (Hindi-English mix) in Roman or Devanagari script; speech recognition may have misheard words.',
    'Intents and their args:',
    '- rename {joke, title}: give joke number `joke` a new title (keep the title words as spoken).',
    '- merge {a, b}: jokes a and b are one joke.',
    `- tag {joke, tag}: tag is one of ${COMMANDS.tags.join(', ')}.`,
    '- note {joke, note}: attach a note.',
    '- confirmLaugh {joke, real}: the laugh on that joke was real (true) or fake/background noise (false).',
    '- fixWord {word}: the selected transcript word should be `word` (e.g. "galat hai, chai-wala bola tha").',
    '- replay {}: play the spoken debrief again.',
    '- delete {joke}: remove a joke.',
    '- none {}: not a command, or you cannot tell.',
    'Joke numbers are 1-based. "is joke" / "this joke" means the current joke if given.',
    'Return only JSON: {"candidates":[{"intent":string,"args":object,"confidence":number}]} with the best reading first and at most one alternative. confidence is 0..1.',
    '',
    `Jokes in this set: ${JSON.stringify(req.context.jokes)}`,
    `Current joke: ${req.context.currentJoke ?? 'none'}. Selected word: ${req.context.selectedWord ? JSON.stringify(req.context.selectedWord) : 'none'}`,
    `Command: ${JSON.stringify(req.text)}`,
  ].join('\n');
}

/**
 * POST /api/command: {text, context} -> {intent, args, confidence, alternatives[], model} | 503 key_not_set.
 * The client only calls this when its regex grammar found nothing (PRD Step 8 parse order).
 */
export function commandRouter(env: NodeJS.ProcessEnv = process.env, fetchFn: FetchFn = fetch): Router {
  const router = Router();
  router.post('/api/command', express.json({ limit: '64kb' }), async (req, res) => {
    const key = env.GROQ_API_KEY?.trim();
    if (!key) return void res.status(503).json({ error: 'key_not_set', provider: 'groq' });
    const parsed = CommandRequest.safeParse(req.body);
    if (!parsed.success) return void res.status(400).json({ error: 'bad_request', detail: parsed.error.issues[0]?.message });

    const model = env.LLM_MODEL?.trim() || LLM.defaultModel;
    try {
      const completion = await postJson<{ choices?: { message?: { content?: string } }[] }>(fetchFn, LLM.chatUrl, {
        headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model,
          messages: [{ role: 'user', content: buildCommandPrompt(parsed.data) }],
          response_format: { type: 'json_object' },
          temperature: 0,
          max_completion_tokens: 1024,
          ...(model.startsWith('openai/gpt-oss') ? { reasoning_effort: 'low' } : {}),
        }),
      });
      let json: unknown;
      try {
        json = JSON.parse(completion.choices?.[0]?.message?.content ?? '');
      } catch {
        throw new Error('LLM did not return JSON');
      }
      const shaped = LlmCommand.safeParse(json);
      if (!shaped.success) throw new Error(`LLM JSON failed the schema: ${shaped.error.issues[0]?.message}`);
      const [top, ...rest] = [...shaped.data.candidates].sort((x, y) => y.confidence - x.confidence);
      res.json({ intent: top!.intent, args: top!.args, confidence: top!.confidence, alternatives: rest.slice(0, 1), model });
    } catch (err) {
      if (err instanceof ProviderError) {
        console.warn(`[command] ${err.message}`);
        if (err.retryAfterSec !== undefined) res.set('Retry-After', String(err.retryAfterSec));
        return void res.status(err.status === 429 ? 429 : 502).json({ error: 'provider_error', provider: 'groq', detail: err.message });
      }
      console.warn(`[command] invalid output: ${(err as Error).message}`);
      res.status(502).json({ error: 'invalid_llm_output', detail: (err as Error).message });
    }
  });
  return router;
}
