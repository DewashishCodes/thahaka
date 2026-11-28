import type { Health } from '@thahaka/shared/types';

const NONE: Health = { stt: { bodhan: false, sarvam: false, groq: false }, llm: false, tts: false, sttDefault: 'bodhan' };

/** GET /api/health. An unreachable server reads as "no keys" so nothing crashes. */
export function fetchHealth(): Promise<Health> {
  return fetch('/api/health')
    .then((r) => (r.ok ? (r.json() as Promise<Health>) : NONE))
    .catch(() => NONE);
}
