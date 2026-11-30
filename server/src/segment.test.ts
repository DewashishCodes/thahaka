import type { AddressInfo } from 'node:net';
import express from 'express';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { segmentRouter } from './routers';

const request = {
  segments: [
    { index: 0, start: 0, end: 20, text: 'Main Pune se hoon' },
    { index: 1, start: 20, end: 30, text: 'Bangalore traffic itna hai' },
  ],
  laughs: [
    { id: 'l1', start: 30, end: 32 },
    { id: 'l2', start: 33, end: 34 },
  ],
  heuristicJokes: [{ title: 'Bangalore traffic itna hai', start: 0, end: 34, laughIds: ['l1', 'l2'] }],
  meta: { venue: 'Canvas' },
};

const llmReply = (content: unknown) =>
  new Response(JSON.stringify({ choices: [{ message: { content: typeof content === 'string' ? content : JSON.stringify(content) } }] }), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  });
const joke = (extra: Record<string, unknown> = {}) => ({
  title: 'Bangalore traffic',
  start: 0,
  end: 34,
  punchlineSegmentIndex: 1,
  laughIds: ['l1', 'l2'],
  isCrowdWork: false,
  ...extra,
});

let close: (() => void) | undefined;
afterEach(() => close?.());

async function call(env: NodeJS.ProcessEnv, reply: Response | null, body: unknown = request) {
  const fetchFn = vi.fn(async () => reply ?? new Response('', { status: 500 }));
  const app = express().use(segmentRouter(env, fetchFn as unknown as typeof fetch));
  const server = app.listen(0);
  await new Promise((r) => server.once('listening', r));
  close = () => server.close();
  const res = await fetch(`http://127.0.0.1:${(server.address() as AddressInfo).port}/api/segment`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  return { res, json: (await res.json()) as Record<string, unknown>, fetchFn };
}

describe('POST /api/segment', () => {
  it('503 key_not_set without GROQ_API_KEY', async () => {
    const { res, json } = await call({}, null);
    expect(res.status).toBe(503);
    expect(json.error).toBe('key_not_set');
  });

  it('returns validated jokes and sends a JSON-mode request to the default model', async () => {
    const { res, json, fetchFn } = await call({ GROQ_API_KEY: 'gk' }, llmReply({ jokes: [joke()] }));
    expect(res.status).toBe(200);
    expect(json).toMatchObject({ model: 'openai/gpt-oss-20b', jokes: [joke()] });
    const [url, init] = fetchFn.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://api.groq.com/openai/v1/chat/completions');
    const body = JSON.parse(init.body as string) as Record<string, unknown>;
    expect(body).toMatchObject({ model: 'openai/gpt-oss-20b', response_format: { type: 'json_object' }, reasoning_effort: 'low' });
    expect(JSON.stringify(body.messages)).toContain('l1');
  });

  it('honours LLM_MODEL and drops gpt-oss-only params for other models', async () => {
    const { fetchFn } = await call({ GROQ_API_KEY: 'gk', LLM_MODEL: 'qwen/qwen3.8-27b' }, llmReply({ jokes: [joke()] }));
    const body = JSON.parse((fetchFn.mock.calls[0] as unknown as [string, RequestInit])[1].body as string) as Record<string, unknown>;
    expect(body.model).toBe('qwen/qwen3.8-27b');
    expect(body.reasoning_effort).toBeUndefined();
  });

  it('cuts titles to 4 words', async () => {
    const { json } = await call({ GROQ_API_KEY: 'gk' }, llmReply({ jokes: [joke({ title: 'Bangalore ka traffic bahut zyada hai' })] }));
    expect((json.jokes as { title: string }[])[0]!.title).toBe('Bangalore ka traffic bahut');
  });

  it.each([
    ['not JSON', 'sure! here are the jokes'],
    ['wrong shape', { jokes: [{ title: 'x' }] }],
    ['an invented laugh', { jokes: [joke({ laughIds: ['l1', 'l9'] })] }],
    ['a dropped laugh', { jokes: [joke({ laughIds: ['l1'] })] }],
    ['a laugh used twice', { jokes: [joke({ laughIds: ['l1'] }), joke({ laughIds: ['l1', 'l2'] })] }],
    ['a one-word title', { jokes: [joke({ title: 'Traffic' })] }],
    ['a bad segment index', { jokes: [joke({ punchlineSegmentIndex: 7 })] }],
  ])('rejects %s with 502 invalid_llm_output', async (_name, content) => {
    const { res, json } = await call({ GROQ_API_KEY: 'gk' }, llmReply(content));
    expect(res.status).toBe(502);
    expect(json.error).toBe('invalid_llm_output');
  });

  it('400 on a malformed request', async () => {
    const { res } = await call({ GROQ_API_KEY: 'gk' }, null, { segments: 'nope' });
    expect(res.status).toBe(400);
  });

  it('provider errors come back as provider_error', async () => {
    const { res, json } = await call({ GROQ_API_KEY: 'gk' }, new Response('{}', { status: 401 }));
    expect(res.status).toBe(502);
    expect(json.error).toBe('provider_error');
  });

  it('moves a punchline that comes after its laugh to the line before the laugh', async () => {
    const body = {
      ...request,
      segments: [...request.segments, { index: 2, start: 30, end: 40, text: 'after the laugh' }],
    };
    const { res, json } = await call({ GROQ_API_KEY: 'gk' }, llmReply({ jokes: [joke({ punchlineSegmentIndex: 2 })] }), body);
    expect(res.status).toBe(200);
    expect((json.jokes as { punchlineSegmentIndex: number }[])[0]!.punchlineSegmentIndex).toBe(1);
  });
});
