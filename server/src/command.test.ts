import type { AddressInfo } from 'node:net';
import express from 'express';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { toCommand } from '@thahaka/shared/commands';
import { commandRouter } from './routers';

const llmReply = (content: unknown) =>
  new Response(JSON.stringify({ choices: [{ message: { content: typeof content === 'string' ? content : JSON.stringify(content) } }] }), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  });
const body = { text: 'teesre wale ko auto bolo', context: { jokes: [{ index: 3, title: 'Joke 3 (1:10)' }] } };

let close: (() => void) | undefined;
afterEach(() => close?.());

async function call(env: NodeJS.ProcessEnv, reply: Response | null, payload: unknown = body) {
  const fetchFn = vi.fn(async () => reply ?? new Response('', { status: 500 }));
  const app = express().use(commandRouter(env, fetchFn as unknown as typeof fetch));
  const server = app.listen(0);
  await new Promise((r) => server.once('listening', r));
  close = () => server.close();
  const res = await fetch(`http://127.0.0.1:${(server.address() as AddressInfo).port}/api/command`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return { res, json: (await res.json()) as Record<string, unknown>, fetchFn };
}

describe('POST /api/command', () => {
  it('503 key_not_set without GROQ_API_KEY, and never calls out', async () => {
    const { res, json, fetchFn } = await call({}, null);
    expect(res.status).toBe(503);
    expect(json.error).toBe('key_not_set');
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('returns the top candidate and one alternative, sorted by confidence', async () => {
    const { res, json, fetchFn } = await call(
      { GROQ_API_KEY: 'gk' },
      llmReply({
        candidates: [
          { intent: 'tag', args: { joke: 3, tag: 'keep' }, confidence: 0.4 },
          { intent: 'rename', args: { joke: 3, title: 'auto', a: null }, confidence: 0.5 },
        ],
      }),
    );
    expect(res.status).toBe(200);
    expect(json).toMatchObject({ intent: 'rename', args: { joke: 3, title: 'auto' }, confidence: 0.5, model: 'openai/gpt-oss-20b' });
    expect(json.alternatives).toEqual([{ intent: 'tag', args: { joke: 3, tag: 'keep' }, confidence: 0.4 }]);
    const sent = JSON.parse((fetchFn.mock.calls[0] as unknown as [string, RequestInit])[1].body as string);
    expect(sent.response_format).toEqual({ type: 'json_object' });
    expect(sent.messages[0].content).toContain('teesre wale ko auto bolo');
  });

  it('502 invalid_llm_output on bad JSON or an unknown intent', async () => {
    expect((await call({ GROQ_API_KEY: 'gk' }, llmReply('not json'))).json.error).toBe('invalid_llm_output');
    expect((await call({ GROQ_API_KEY: 'gk' }, llmReply({ candidates: [{ intent: 'dance', args: {}, confidence: 1 }] }))).res.status).toBe(502);
  });

  it('passes 429 through with Retry-After', async () => {
    const { res } = await call({ GROQ_API_KEY: 'gk' }, new Response('slow down', { status: 429, headers: { 'retry-after': '7' } }));
    expect(res.status).toBe(429);
    expect(res.headers.get('retry-after')).toBe('7');
  });

  it('400 on empty text', async () => {
    expect((await call({ GROQ_API_KEY: 'gk' }, null, { text: ' ' })).res.status).toBe(400);
  });
});

describe('toCommand', () => {
  it('checks args against the intent', () => {
    expect(toCommand('rename', { joke: 3, title: ' auto ' })).toEqual({ intent: 'rename', joke: 3, title: 'auto' });
    expect(toCommand('rename', { joke: 3 })).toBeNull();
    expect(toCommand('tag', { joke: 1, tag: 'Keep' })).toEqual({ intent: 'tag', joke: 1, tag: 'keep' });
    expect(toCommand('tag', { joke: 1, tag: 'maybe' })).toBeNull();
    expect(toCommand('merge', { a: 2, b: 2 })).toBeNull();
    expect(toCommand('replay')).toEqual({ intent: 'replay' });
    expect(toCommand('none')).toBeNull();
  });
});
