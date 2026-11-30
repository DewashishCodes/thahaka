import express, { Router } from 'express';
import { z } from 'zod';
import { LLM, SEGMENTER } from '@thahaka/shared/config';
import { postJson, ProviderError, type FetchFn } from './stt/provider';

const SegmentIn = z.object({
  index: z.number().int().min(0),
  start: z.number(),
  end: z.number(),
  text: z.string().max(LLM.maxTextChars),
});
const LaughIn = z.object({ id: z.string().min(1).max(100), start: z.number(), end: z.number() });
const HeuristicIn = z.object({ title: z.string().max(200), start: z.number(), end: z.number(), laughIds: z.array(z.string()) });

export const SegmentRequest = z.object({
  segments: z.array(SegmentIn).max(LLM.maxSegments),
  laughs: z.array(LaughIn).min(1).max(LLM.maxLaughs),
  heuristicJokes: z.array(HeuristicIn).max(LLM.maxLaughs),
  meta: z.object({ venue: z.string().max(200).optional(), languages: z.array(z.string().max(40)).max(10).optional() }).default({}),
});
export type SegmentRequest = z.infer<typeof SegmentRequest>;

/** PRD §7.3 output schema. */
export const LlmJokes = z.object({
  jokes: z.array(
    z.object({
      title: z.string().min(1),
      start: z.number(),
      end: z.number(),
      punchlineSegmentIndex: z.number().int(),
      laughIds: z.array(z.string()).min(1),
      isCrowdWork: z.boolean(),
    }),
  ),
});
export type LlmJokes = z.infer<typeof LlmJokes>;

export function buildPrompt(req: SegmentRequest): string {
  return [
    'You split a stand-up comedy set into jokes. The set is Hinglish (Hindi-English code-mix) written in Roman script.',
    'Each laugh from the audience ends a joke. A rough heuristic split is given; improve it.',
    'Rules:',
    '- Use only the laugh ids given. Never invent a laugh. Each laugh id belongs to at most one joke, and every joke has at least one laugh.',
    '- You may merge neighbouring jokes (a tag, callback or act-out that continues the same bit). Keep jokes in time order.',
    '- start/end in seconds: start where the joke\'s setup begins, end at its last laugh\'s end.',
    '- punchlineSegmentIndex: the index of the transcript segment with the punchline, or -1 if there is no transcript.',
    `- title: ${SEGMENTER.llmTitleMinWords}-${SEGMENTER.llmTitleMaxWords} words naming the bit, in the same Hinglish as the set (Roman script), e.g. "Bangalore traffic", "Mummy aur gym".`,
    '- isCrowdWork: true when the comedian is talking with audience members instead of performing written material.',
    'Return only a JSON object: {"jokes":[{"title":string,"start":number,"end":number,"punchlineSegmentIndex":number,"laughIds":string[],"isCrowdWork":boolean}]}',
    '',
    `Set info: ${JSON.stringify(req.meta)}`,
    `Transcript segments: ${JSON.stringify(req.segments)}`,
    `Laughs: ${JSON.stringify(req.laughs)}`,
    `Heuristic jokes: ${JSON.stringify(req.heuristicJokes)}`,
  ].join('\n');
}

/**
 * Checks what zod can't: every laugh id is known and used exactly once, segment indexes exist, titles are 2–4 words
 * (longer titles are cut to 4). Returns the cleaned jokes or throws with the reason.
 */
export function checkJokes(out: LlmJokes, req: SegmentRequest): LlmJokes['jokes'] {
  const known = new Set(req.laughs.map((l) => l.id));
  const segIdx = new Set(req.segments.map((s) => s.index));
  const used = new Set<string>();
  const jokes = out.jokes.map((jIn, n) => {
    let j = jIn;
    for (const id of j.laughIds) {
      if (!known.has(id)) throw new Error(`joke ${n + 1}: unknown laugh ${id}`);
      if (used.has(id)) throw new Error(`joke ${n + 1}: laugh ${id} used twice`);
      used.add(id);
    }
    if (j.punchlineSegmentIndex !== -1 && !segIdx.has(j.punchlineSegmentIndex)) throw new Error(`joke ${n + 1}: bad punchlineSegmentIndex`);
    // The punchline comes before its laugh. If the LLM picked a later line, use the last line that starts before it.
    const firstLaugh = Math.min(...j.laughIds.map((id) => req.laughs.find((l) => l.id === id)!.start));
    const chosen = req.segments.find((s) => s.index === j.punchlineSegmentIndex);
    if (chosen && chosen.start >= firstLaugh) {
      const before = req.segments.filter((s) => s.start < firstLaugh).sort((a, b) => b.start - a.start)[0];
      j = { ...j, punchlineSegmentIndex: before ? before.index : -1 };
    }
    if (!(j.end > j.start)) throw new Error(`joke ${n + 1}: end before start`);
    const words = j.title.trim().split(/\s+/).filter(Boolean);
    if (words.length < SEGMENTER.llmTitleMinWords) throw new Error(`joke ${n + 1}: title too short`);
    return { ...j, title: words.slice(0, SEGMENTER.llmTitleMaxWords).join(' ') };
  });
  // Dropping a laugh loses data as surely as inventing one does.
  const missing = [...known].filter((id) => !used.has(id));
  if (missing.length) throw new Error(`laughs left out: ${missing.join(', ')}`);
  return jokes;
}

/**
 * POST /api/segment: {segments, laughs, heuristicJokes, meta} -> {jokes, model} | 503 key_not_set.
 * Invalid LLM output is a 502 invalid_llm_output, and the client keeps the heuristic split.
 */
export function segmentRouter(env: NodeJS.ProcessEnv = process.env, fetchFn: FetchFn = fetch): Router {
  const router = Router();
  router.post('/api/segment', express.json({ limit: '1mb' }), async (req, res) => {
    const key = env.GROQ_API_KEY?.trim();
    if (!key) return void res.status(503).json({ error: 'key_not_set', provider: 'groq' });
    const parsed = SegmentRequest.safeParse(req.body);
    if (!parsed.success) return void res.status(400).json({ error: 'bad_request', detail: parsed.error.issues[0]?.message });

    const model = env.LLM_MODEL?.trim() || LLM.defaultModel;
    try {
      const completion = await postJson<{ choices?: { message?: { content?: string } }[] }>(fetchFn, LLM.chatUrl, {
        headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model,
          messages: [{ role: 'user', content: buildPrompt(parsed.data) }],
          response_format: { type: 'json_object' },
          temperature: 0.2,
          max_completion_tokens: LLM.maxCompletionTokens,
          // Only gpt-oss accepts these effort values; other models would 400.
          ...(model.startsWith('openai/gpt-oss') ? { reasoning_effort: 'low' } : {}),
        }),
      });
      const content = completion.choices?.[0]?.message?.content ?? '';
      let json: unknown;
      try {
        json = JSON.parse(content);
      } catch {
        throw new Error('LLM did not return JSON');
      }
      const shaped = LlmJokes.safeParse(json);
      if (!shaped.success) throw new Error(`LLM JSON failed the schema: ${shaped.error.issues[0]?.message}`);
      res.json({ jokes: checkJokes(shaped.data, parsed.data), model });
    } catch (err) {
      if (err instanceof ProviderError) {
        console.warn(`[llm] ${err.message}`);
        if (err.retryAfterSec !== undefined) res.set('Retry-After', String(err.retryAfterSec));
        return void res.status(err.status === 429 ? 429 : 502).json({ error: 'provider_error', provider: 'groq', detail: err.message });
      }
      console.warn(`[llm] invalid output: ${(err as Error).message}`);
      res.status(502).json({ error: 'invalid_llm_output', detail: (err as Error).message });
    }
  });
  return router;
}
