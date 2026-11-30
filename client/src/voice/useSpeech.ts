import { useCallback, useEffect, useRef, useState } from 'react';
import { S } from '@thahaka/shared/strings';

// Minimal Web Speech API types (not in TypeScript's DOM lib).
interface RecognitionResultEvent {
  resultIndex: number;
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
  onspeechstart: (() => void) | null;
  onspeechend: (() => void) | null;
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
 * Speech recognition in the app language (en-IN or hi-IN). Tap to talk (it stops by itself when you pause) or hold
 * and release. `interim` shows the words as they are recognised; `onText` gets the final transcript.
 */
export function useSpeech(onText: (text: string) => void, lang: string = S.speechLang) {
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [interim, setInterim] = useState('');
  const [error, setError] = useState<SpeechError | null>(null);
  const rec = useRef<Recognition | null>(null);
  const finalText = useRef('');
  const latest = useRef('');
  const cb = useRef(onText);
  cb.current = onText;

  useEffect(() => () => rec.current?.abort(), []);

  const start = useCallback(() => {
    const Ctor = recognitionCtor();
    if (!Ctor || rec.current) return;
    const r = new Ctor();
    r.lang = lang;
    r.interimResults = true;
    r.continuous = false; // ends by itself after a pause, so a tap is enough
    r.maxAlternatives = 1;
    finalText.current = '';
    latest.current = '';
    setInterim('');
    setError(null);
    r.onresult = (e) => {
      let fin = '';
      let tmp = '';
      for (let i = 0; i < e.results.length; i++) {
        const res = e.results[i]!;
        if (res.isFinal) fin += res[0]!.transcript;
        else tmp += res[0]!.transcript;
      }
      finalText.current = fin.trim();
      latest.current = (fin + ' ' + tmp).trim();
      setInterim(latest.current);
    };
    r.onspeechstart = () => setSpeaking(true);
    r.onspeechend = () => setSpeaking(false);
    r.onerror = (e) => {
      const kind: SpeechError =
        e.error === 'not-allowed' || e.error === 'service-not-allowed'
          ? 'not-allowed'
          : e.error === 'no-speech'
            ? 'no-speech'
            : e.error === 'network'
              ? 'network'
              : 'other';
      if (e.error !== 'aborted') setError(kind);
    };
    r.onend = () => {
      rec.current = null;
      setListening(false);
      setSpeaking(false);
      // Released before Chrome marked the words final: use what it heard so far.
      const text = finalText.current || latest.current;
      if (text) cb.current(text);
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

  return { supported: speechSupported(), listening, speaking, interim, error, start, stop };
}
