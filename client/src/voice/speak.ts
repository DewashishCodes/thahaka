import { splitSentences } from '@thahaka/shared/debrief';
import { S } from '@thahaka/shared/strings';
import { fetchHealth } from '../health';

export type Voice = 'bodhan' | 'browser' | 'none';

let current: { cancel: () => void } | null = null;
/** Set after a non-retryable /api/tts failure (e.g. a key without TTS access) so we stop spending calls this session. */
let bodhanOff = false;

/** Picks a voice for the app language (Hindi/Hinglish: hi-IN then en-IN; English: en-IN first), else the default. */
function browserVoice(): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis.getVoices();
  for (const lang of S.voiceLangs) {
    const v = voices.find((x) => x.lang.replace('_', '-').toLowerCase() === lang.toLowerCase());
    if (v) return v;
  }
  return undefined;
}

function speakBrowser(sentences: string[], signal: { cancelled: boolean }): Promise<void> {
  if (!('speechSynthesis' in window) || !sentences.length) return Promise.resolve();
  const synth = window.speechSynthesis;
  return new Promise((resolve) => {
    const voice = browserVoice();
    let left = sentences.length;
    for (const s of sentences) {
      const u = new SpeechSynthesisUtterance(s);
      u.lang = voice?.lang ?? S.voiceLangs[0]!;
      if (voice) u.voice = voice;
      u.onend = u.onerror = () => {
        if (--left === 0 || signal.cancelled) resolve();
      };
      synth.speak(u);
    }
  });
}

async function fetchTts(text: string): Promise<Blob | 'retryable' | 'off'> {
  try {
    const res = await fetch('/api/tts', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text, lang: S.ttsLang }) });
    if (res.ok) return await res.blob();
    return res.status === 429 ? 'retryable' : 'off';
  } catch {
    return 'retryable';
  }
}

function playBlob(blob: Blob, signal: { cancelled: boolean; audio?: HTMLAudioElement }): Promise<boolean> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(blob);
    const audio = new Audio(url);
    signal.audio = audio;
    const done = (ok: boolean) => {
      URL.revokeObjectURL(url);
      resolve(ok);
    };
    audio.onended = () => done(true);
    audio.onerror = () => done(false);
    audio.play().catch(() => done(false));
  });
}

/**
 * Speaks text: Bodhan TTS sentence by sentence when a key is set (next sentence fetched while one plays),
 * otherwise, or on any failure, the browser's speechSynthesis. Starting a new speech stops the previous one.
 */
export async function speak(text: string): Promise<Voice> {
  stopSpeaking();
  const signal: { cancelled: boolean; audio?: HTMLAudioElement } = { cancelled: false };
  current = {
    cancel: () => {
      signal.cancelled = true;
      signal.audio?.pause();
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    },
  };
  const sentences = splitSentences(text);
  const useBodhan = !bodhanOff && (await fetchHealth()).tts;
  if (useBodhan) {
    let next = fetchTts(sentences[0]!);
    for (let i = 0; i < sentences.length; i++) {
      const got = await next;
      if (signal.cancelled) return 'bodhan';
      if (typeof got === 'string') {
        if (got === 'off') bodhanOff = true;
        await speakBrowser(sentences.slice(i), signal);
        return i === 0 ? 'browser' : 'bodhan';
      }
      if (i + 1 < sentences.length) next = fetchTts(sentences[i + 1]!);
      if (!(await playBlob(got, signal))) {
        if (signal.cancelled) return 'bodhan';
        await speakBrowser(sentences.slice(i), signal);
        return 'browser';
      }
    }
    return 'bodhan';
  }
  if (!('speechSynthesis' in window)) return 'none';
  await speakBrowser(sentences, signal);
  return 'browser';
}

export function stopSpeaking() {
  current?.cancel();
  current = null;
}
