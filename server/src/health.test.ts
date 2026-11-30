import { describe, expect, it } from 'vitest';
import { getHealth } from './health';

describe('getHealth', () => {
  it('reports nothing configured with an empty env', () => {
    expect(getHealth({})).toEqual({
      stt: { bodhan: false, sarvam: false, groq: false },
      llm: false,
      tts: false,
      sttDefault: 'bodhan',
    });
  });

  it('treats blank keys as unset and respects STT/TTS provider choice', () => {
    const h = getHealth({ BODHAN_API_KEY: 'x', GROQ_API_KEY: '  ', STT_PROVIDER: 'Sarvam', TTS_PROVIDER: 'browser' });
    expect(h.stt).toEqual({ bodhan: true, sarvam: false, groq: false });
    expect(h.llm).toBe(false);
    expect(h.tts).toBe(false);
    expect(h.sttDefault).toBe('sarvam');
  });

  it('falls back to bodhan for an unknown STT provider', () => {
    expect(getHealth({ STT_PROVIDER: 'whisperx' }).sttDefault).toBe('bodhan');
  });
});

import { getHealth as gh } from './health';
describe('tts key', () => {
  it('is on with only BODHAN_TTS_API_KEY', () => expect(gh({ BODHAN_TTS_API_KEY: 'x' }).tts).toBe(true));
});
