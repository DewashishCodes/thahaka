export type SttName = 'bodhan' | 'sarvam' | 'groq';

export interface Health {
  stt: Record<SttName, boolean>;
  llm: boolean;
  tts: boolean;
  sttDefault: SttName;
}

const STT_NAMES: SttName[] = ['bodhan', 'sarvam', 'groq'];

// Reports which providers have a key set. Never returns the keys themselves.
export function getHealth(env: NodeJS.ProcessEnv): Health {
  const has = (name: string) => Boolean(env[name]?.trim());
  const requested = env.STT_PROVIDER?.trim().toLowerCase() as SttName | undefined;
  return {
    stt: { bodhan: has('BODHAN_API_KEY'), sarvam: has('SARVAM_API_KEY'), groq: has('GROQ_API_KEY') },
    llm: has('GROQ_API_KEY'),
    tts: env.TTS_PROVIDER?.trim().toLowerCase() !== 'browser' && has('BODHAN_API_KEY'),
    sttDefault: requested && STT_NAMES.includes(requested) ? requested : 'bodhan',
  };
}
