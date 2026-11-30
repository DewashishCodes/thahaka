import { useCallback, useEffect, useRef, useState } from 'react';
import { S } from '@thahaka/shared/strings';

// Minimal Web Speech API types (not in TypeScript's DOM lib).
interface RecognitionResultEvent {
  results: ArrayLike<ArrayLike<{ transcript: string; confidence: number }> & { isFinal: boolean }>;
}
interface Recognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onresult: ((e: RecognitionResultEvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
type RecognitionCtor = new () => Recognition;

function recognitionCtor(): RecognitionCtor | undefined {
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

/** PRD §8: Web Speech unsupported (non-Chrome) -> text box + "Voice commands need Chrome". */
export const speechSupported = () => typeof window !== 'undefined' && !!recognitionCtor();

export type SpeechError = 'not-allowed' | 'no-speech' | 'network' | 'other';

/**
 * Hold-to-talk speech recognition (in the app language: en-IN or hi-IN; final results only). Call `start()` on press and `stop()` on release;
 * `onText` gets the final transcript once the engine finishes.
 */
export function useSpeech(onText: (text: string) => void, lang: string = S.speechLang) {
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<SpeechError | null>(null);
  const rec = useRef<Recognition | null>(null);
  const heard = useRef('');
  const cb = useRef(onText);
  cb.current = onText;

  useEffect(() => () => rec.current?.abort(), []);

  const start = useCallback(() => {
    const Ctor = recognitionCtor();
    if (!Ctor || rec.current) return;
    const r = new Ctor();
    r.lang = lang;
    r.interimResults = false;
    r.continuous = true; // keep listening while the button is held
    r.maxAlternatives = 1;
    heard.current = '';
    setError(null);
    r.onresult = (e) => {
      const parts: string[] = [];
      for (let i = 0; i < e.results.length; i++) if (e.results[i]!.isFinal) parts.push(e.results[i]![0]!.transcript);
      heard.current = parts.join(' ').trim();
    };
    r.onerror = (e) => {
      const kind: SpeechError =
        e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'not-allowed' : e.error === 'no-speech' ? 'no-speech' : e.error === 'network' ? 'network' : 'other';
      if (e.error !== 'aborted') setError(kind);
    };
    r.onend = () => {
      rec.current = null;
      setListening(false);
      if (heard.current) cb.current(heard.current);
    };
    rec.current = r;
    try {
      r.start();
      setListening(true);
    } catch {
      rec.current = null;
      setError('other');
    }
  }, [lang]);

  const stop = useCallback(() => rec.current?.stop(), []);

  return { supported: speechSupported(), listening, error, start, stop };
}
