import type { Health, SttProviderName } from '@thahaka/shared/types';

const STT_NAMES: SttProviderName[] = ['bodhan', 'sarvam', 'groq'];

// Reports which providers have a key set. Never returns the keys themselves.
export function getHealth(env: NodeJS.ProcessEnv): Health {
  const has = (name: string) => Boolean(env[name]?.trim());
  const requested = env.STT_PROVIDER?.trim().toLowerCase() as SttProviderName | undefined;
  return {
    stt: { bodhan: has('BODHAN_API_KEY'), sarvam: has('SARVAM_API_KEY'), groq: has('GROQ_API_KEY') },
    llm: has('GROQ_API_KEY'),
    tts: env.TTS_PROVIDER?.trim().toLowerCase() !== 'browser' && (has('BODHAN_TTS_API_KEY') || has('BODHAN_API_KEY')),
    sttDefault: requested && STT_NAMES.includes(requested) ? requested : 'bodhan',
  };
}
