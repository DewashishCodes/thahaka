import type { AddressInfo } from 'node:net';
import express from 'express';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ttsRouter } from './routers';
import { ttsVoice } from './tts';

const wav = () => {
  const b = Buffer.alloc(64);
  b.write('RIFF', 0);
  b.write('WAVE', 8);
  return new Response(new Uint8Array(b), { status: 200, headers: { 'content-type': 'audio/wav' } });
};

let close: (() => void) | undefined;
afterEach(() => close?.());

async function call(env: NodeJS.ProcessEnv, reply: Response | null, body: unknown = { text: 'Paanch jokes.' }) {
  const fetchFn = vi.fn(async () => reply ?? new Response('', { status: 500 }));
  const app = express().use(ttsRouter(env, fetchFn as unknown as typeof fetch));
  const server = app.listen(0);
  await new Promise((r) => server.once('listening', r));
  close = () => server.close();
  const res = await fetch(`http://127.0.0.1:${(server.address() as AddressInfo).port}/api/tts`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  return { res, fetchFn };
}

describe('POST /api/tts', () => {
  it('503 key_not_set without a Bodhan key', async () => {
    const { res, fetchFn } = await call({}, null);
    expect(res.status).toBe(503);
    expect(((await res.json()) as { error: string }).error).toBe('key_not_set');
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('503 when TTS_PROVIDER=browser even with a key', async () => {
    const { res } = await call({ BODHAN_API_KEY: 'bk', TTS_PROVIDER: 'browser' }, null);
    expect(res.status).toBe(503);
  });

  it('sends the documented indic-speak request and returns the WAV', async () => {
    const { res, fetchFn } = await call({ BODHAN_API_KEY: 'bk', BODHAN_TTS_VOICE: 'amit' }, wav());
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('audio/wav');
    const [url, init] = fetchFn.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://api.bodhan.ai/v1/audio/speech');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer bk');
    expect(JSON.parse(init.body as string)).toEqual({
      model: 'indic-speak',
      input: 'Paanch jokes.',
      voice: 'Amit',
      instructions: '{"lang":"hi","style":"happy"}',
    });
  });

  it('400 on empty or too-long text', async () => {
    expect((await call({ BODHAN_API_KEY: 'bk' }, null, { text: '' })).res.status).toBe(400);
    expect((await call({ BODHAN_API_KEY: 'bk' }, null, { text: 'x'.repeat(301) })).res.status).toBe(400);
  });

  it('502 when Bodhan refuses (e.g. a key without indic-speak access)', async () => {
    const { res } = await call({ BODHAN_API_KEY: 'bk' }, new Response('{"error":{"code":"403"}}', { status: 403 }));
    expect(res.status).toBe(502);
  });

  it('502 when the reply is not WAV', async () => {
    const { res } = await call({ BODHAN_API_KEY: 'bk' }, new Response('{}', { status: 200 }));
    expect(res.status).toBe(502);
  });
});

describe('ttsVoice', () => {
  it('defaults to Kavya and ignores unknown voices', () => {
    expect(ttsVoice({})).toBe('Kavya');
    expect(ttsVoice({ BODHAN_TTS_VOICE: 'Bob' })).toBe('Kavya');
    expect(ttsVoice({ BODHAN_TTS_VOICE: 'suhani' })).toBe('Suhani');
  });
});

describe('separate TTS key', () => {
  it('prefers BODHAN_TTS_API_KEY over BODHAN_API_KEY', async () => {
    const { res, fetchFn } = await call({ BODHAN_API_KEY: 'stt', BODHAN_TTS_API_KEY: 'tts' }, wav());
    expect(res.status).toBe(200);
    const [, init] = fetchFn.mock.calls[0] as unknown as [string, RequestInit];
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer tts');
  });
  it('works with only BODHAN_TTS_API_KEY', async () => {
    expect((await call({ BODHAN_TTS_API_KEY: 'tts' }, wav())).res.status).toBe(200);
  });
});
