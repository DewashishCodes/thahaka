import type { AddressInfo } from 'node:net';
import express from 'express';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PROVIDERS } from '@thahaka/shared/config';
import { transcribeRouter } from '../transcribe';
import { bodhan, transliterateToRoman } from './bodhan';
import { groq, groqPrompt, HINGLISH_HINT } from './groq';
import { parseRetryAfter, ProviderError } from './provider';
import { sarvam } from './sarvam';

type Call = { url: string; init: RequestInit };

/** A fetch mock that records calls and replies with the queued responses in order. */
function mockFetch(...responses: Response[]) {
  const calls: Call[] = [];
  const fn = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
    calls.push({ url: String(url), init: init ?? {} });
    const r = responses.shift();
    if (!r) throw new Error('unexpected fetch');
    return r;
  });
  return { fn: fn as unknown as typeof fetch, calls };
}
const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...headers } });

const wavBytes = () => {
  const b = Buffer.alloc(100);
  b.write('RIFF', 0);
  b.write('WAVE', 8);
  return b;
};
const wav = () => new Blob([new Uint8Array(wavBytes())], { type: 'audio/wav' });
const form = (init: RequestInit) => init.body as FormData;

describe('bodhan adapter', () => {
  it('posts multipart file/model/language with a bearer key and reads {text}', async () => {
    const { fn, calls } = mockFetch(json({ text: ' Namaste Bandra ' }));
    const out = await bodhan.transcribe(wav(), { vocab: ['Canvas'] }, 'bk', fn);
    expect(out).toEqual({ text: 'Namaste Bandra', roman: false });
    expect(calls[0]!.url).toBe('https://api.bodhan.ai/v1/audio/transcriptions');
    expect((calls[0]!.init.headers as Record<string, string>).Authorization).toBe('Bearer bk');
    const f = form(calls[0]!.init);
    expect(f.get('model')).toBe('indic-transcribe');
    expect(f.get('language')).toBe('hi');
    expect(f.get('file')).toBeInstanceOf(Blob);
  });

  it('transliterates Devanagari to Roman', async () => {
    const { fn, calls } = mockFetch(json({ transliteration: 'namaste', truncated: false }));
    expect(await transliterateToRoman('नमस्ते', 'bk', fn)).toBe('namaste');
    expect(calls[0]!.url).toBe('https://api.bodhan.ai/transliterate');
    expect(JSON.parse(calls[0]!.init.body as string)).toEqual({ text: 'नमस्ते', language: 'hi', script: 'roman' });
  });
});

describe('sarvam adapter', () => {
  it('uses saaras:v4 translit with keyterms and the subscription-key header', async () => {
    const { fn, calls } = mockFetch(json({ transcript: 'mera phone number hai', language_code: 'hi-IN' }));
    const long = 'x'.repeat(65);
    const vocab = [...Array.from({ length: 60 }, (_, i) => `term${i}`), long];
    const out = await sarvam.transcribe(wav(), { vocab }, 'sk', fn);
    expect(out).toEqual({ text: 'mera phone number hai', roman: true });
    expect(calls[0]!.url).toBe('https://api.sarvam.ai/speech-to-text');
    expect((calls[0]!.init.headers as Record<string, string>)['api-subscription-key']).toBe('sk');
    const f = form(calls[0]!.init);
    expect([f.get('model'), f.get('mode'), f.get('language_code')]).toEqual(['saaras:v4', 'translit', 'hi-IN']);
    const keyterms = JSON.parse(f.get('keyterms') as string) as string[];
    expect(keyterms).toHaveLength(50);
    expect(keyterms).not.toContain(long);
  });

  it('omits keyterms when there is no vocabulary', async () => {
    const { fn, calls } = mockFetch(json({ transcript: 'ok' }));
    await sarvam.transcribe(wav(), { vocab: [] }, 'sk', fn);
    expect(form(calls[0]!.init).has('keyterms')).toBe(false);
  });
});

describe('groq adapter', () => {
  it('sends whisper-large-v3 verbose_json with the Hinglish prompt', async () => {
    const { fn, calls } = mockFetch(json({ text: 'yaar traffic', segments: [] }));
    const out = await groq.transcribe(wav(), { vocab: ['Bandra'] }, 'gk', fn);
    expect(out).toEqual({ text: 'yaar traffic', roman: false });
    expect(calls[0]!.url).toBe('https://api.groq.com/openai/v1/audio/transcriptions');
    const f = form(calls[0]!.init);
    expect([f.get('model'), f.get('response_format'), f.get('temperature')]).toEqual(['whisper-large-v3', 'verbose_json', '0']);
    expect(f.get('prompt')).toContain('Bandra');
  });

  it('keeps the prompt under the length cap', () => {
    const p = groqPrompt(Array.from({ length: 200 }, (_, i) => `Venue number ${i}`));
    expect(p.startsWith(HINGLISH_HINT)).toBe(true);
    expect(p.length).toBeLessThanOrEqual(PROVIDERS.groq.maxPromptChars);
  });
});

describe('provider errors', () => {
  it('429 carries retry-after; 401 does not', async () => {
    const limited = mockFetch(json({}, 429, { 'retry-after': '7' }));
    await expect(groq.transcribe(wav(), { vocab: [] }, 'gk', limited.fn)).rejects.toMatchObject({ status: 429, retryAfterSec: 7 });
    const denied = mockFetch(json({ error: 'Invalid API Key' }, 401));
    const err = (await groq.transcribe(wav(), { vocab: [] }, 'gk', denied.fn).catch((e: unknown) => e)) as ProviderError;
    expect(err.status).toBe(401);
    expect(err.retryAfterSec).toBeUndefined();
  });

  it('network failures are retryable', async () => {
    const fn = vi.fn(async () => {
      throw new TypeError('fetch failed');
    }) as unknown as typeof fetch;
    await expect(bodhan.transcribe(wav(), { vocab: [] }, 'bk', fn)).rejects.toMatchObject({ status: 504, retryAfterSec: 2 });
  });

  it('parses retry-after seconds, dates and garbage', () => {
    expect(parseRetryAfter('3')).toBe(3);
    expect(parseRetryAfter(null)).toBe(PROVIDERS.defaultRetryAfterSec);
    expect(parseRetryAfter('soon')).toBe(PROVIDERS.defaultRetryAfterSec);
    expect(parseRetryAfter(new Date(Date.now() + 5000).toUTCString())).toBeGreaterThanOrEqual(4);
  });
});

describe('POST /api/transcribe', () => {
  let close: (() => void) | undefined;
  afterEach(() => close?.());

  async function serve(env: NodeJS.ProcessEnv, fetchFn: typeof fetch) {
    const app = express().use(transcribeRouter(env, fetchFn));
    const server = app.listen(0);
    await new Promise((r) => server.once('listening', r));
    close = () => server.close();
    return `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/transcribe`;
  }
  const post = (url: string, fields: Record<string, string | Blob>) => {
    const f = new FormData();
    for (const [k, v] of Object.entries(fields)) f.append(k, v);
    return fetch(url, { method: 'POST', body: f });
  };

  it('503 key_not_set when the provider has no key', async () => {
    const url = await serve({ STT_PROVIDER: 'sarvam' }, mockFetch().fn);
    const res = await post(url, { file: wav() });
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ error: 'key_not_set', provider: 'sarvam' });
  });

  it('transcribes, and transliterates Devanagari when a Bodhan key is set', async () => {
    const { fn, calls } = mockFetch(json({ text: 'नमस्ते' }), json({ transliteration: 'namaste' }));
    const url = await serve({ BODHAN_API_KEY: 'bk' }, fn);
    const res = await post(url, { file: wav(), vocab: '["Canvas"]' });
    const body = (await res.json()) as Record<string, unknown>;
    expect(res.status).toBe(200);
    expect(body).toMatchObject({ text: 'नमस्ते', textRoman: 'namaste', provider: 'bodhan' });
    expect(calls).toHaveLength(2);
  });

  it('falls back to the Groq LLM for Roman when Bodhan transliteration fails', async () => {
    const llm = json({ choices: [{ message: { content: JSON.stringify({ roman: 'paanch jokes ek laugh per minute' }) } }] });
    const { fn, calls } = mockFetch(json({ text: 'पाँच जोक्स एक लाफ पर मिनट' }), json({ detail: 'Not Found' }, 404), llm);
    const url = await serve({ BODHAN_API_KEY: 'bk', GROQ_API_KEY: 'gk' }, fn);
    const body = (await (await post(url, { file: wav() })).json()) as Record<string, unknown>;
    expect(body).toMatchObject({ text: 'पाँच जोक्स एक लाफ पर मिनट', textRoman: 'paanch jokes ek laugh per minute' });
    expect(calls.map((c) => c.url)).toEqual([PROVIDERS.bodhan.sttUrl, PROVIDERS.bodhan.transliterateUrl, 'https://api.groq.com/openai/v1/chat/completions']);
  });

  it('keeps the original script when the LLM answer is still Devanagari', async () => {
    const llm = json({ choices: [{ message: { content: JSON.stringify({ roman: 'नमस्ते' }) } }] });
    const { fn } = mockFetch(json({ text: 'नमस्ते' }), json({}, 404), llm);
    const url = await serve({ BODHAN_API_KEY: 'bk', GROQ_API_KEY: 'gk' }, fn);
    const res = await post(url, { file: wav() });
    expect(res.status).toBe(200);
    expect(((await res.json()) as Record<string, unknown>).textRoman).toBeUndefined();
  });

  it('skips transliteration when TRANSLITERATE=false', async () => {
    const { fn, calls } = mockFetch(json({ text: 'नमस्ते' }));
    const url = await serve({ BODHAN_API_KEY: 'bk', TRANSLITERATE: 'false' }, fn);
    const body = (await (await post(url, { file: wav() })).json()) as Record<string, unknown>;
    expect(body.textRoman).toBeUndefined();
    expect(calls).toHaveLength(1);
  });

  it('passes a provider 429 through with Retry-After', async () => {
    const url = await serve({ GROQ_API_KEY: 'gk' }, mockFetch(json({}, 429, { 'retry-after': '4' })).fn);
    const res = await post(url, { file: wav(), provider: 'groq' });
    expect(res.status).toBe(429);
    expect(res.headers.get('retry-after')).toBe('4');
  });

  it('a rejected key is a 502 with no Retry-After (do not retry)', async () => {
    const url = await serve({ GROQ_API_KEY: 'gk' }, mockFetch(json({}, 401)).fn);
    const res = await post(url, { file: wav(), provider: 'groq' });
    expect(res.status).toBe(502);
    expect(res.headers.get('retry-after')).toBeNull();
  });

  it('rejects non-WAV uploads and unknown providers', async () => {
    const url = await serve({ GROQ_API_KEY: 'gk' }, mockFetch().fn);
    expect((await post(url, { file: new Blob(['hello']), provider: 'groq' })).status).toBe(400);
    expect((await post(url, { file: wav(), provider: 'nope' })).status).toBe(400);
  });
});
