import { useEffect, useRef, useState, type FormEvent } from 'react';
import { S } from '@thahaka/shared/strings';
import { useSpeech } from '../voice/useSpeech';
import { LiveWaveform } from './Waveforms';

const isAndroid = () => /Android/i.test(navigator.userAgent);

/** While listening on desktop, a second mic stream feeds the live waveform. (On Android Chrome's speech engine owns the mic, so the wave is drawn from speech events instead.) */
function useListeningStream(listening: boolean): MediaStream | null {
  const [stream, setStream] = useState<MediaStream | null>(null);
  useEffect(() => {
    if (!listening || isAndroid() || !navigator.mediaDevices?.getUserMedia) return;
    let s: MediaStream | null = null;
    let cancelled = false;
    navigator.mediaDevices
      .getUserMedia({ audio: true })
      .then((got) => {
        if (cancelled) got.getTracks().forEach((t) => t.stop());
        else setStream((s = got));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      s?.getTracks().forEach((t) => t.stop());
      setStream(null);
    };
  }, [listening]);
  return stream;
}

/**
 * The voice button (PRD Step 8). Tap to talk (it stops by itself when you pause), or hold and release. While it
 * listens it shows a live waveform and the words as they are recognised. Without Web Speech (non-Chrome) it becomes a
 * text box with the "Voice commands need Chrome" banner (PRD §8). The keyboard toggle lets anyone type instead.
 */
export function VoiceInput({
  onText,
  placeholder,
  label = S.holdToTalk,
  disabled = false,
}: {
  onText: (text: string) => void;
  placeholder: string;
  label?: string;
  disabled?: boolean;
}) {
  const { supported, listening, speaking, interim, error, start, stop } = useSpeech(onText);
  const stream = useListeningStream(listening);
  const [typing, setTyping] = useState(false);
  const [draft, setDraft] = useState('');
  const pressedAt = useRef(0);
  const showText = !supported || typing;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setDraft('');
    onText(text);
  };

  return (
    <div className="flex flex-col gap-2">
      {!supported && (
        <p role="status" className="rounded-xl bg-ink/[0.05] px-3 py-2 text-sm">
          {S.voiceNeedsChrome}
        </p>
      )}
      <div className="flex items-center gap-2">
        {supported && (
          <button
            type="button"
            disabled={disabled}
            aria-pressed={listening}
            aria-label={listening ? S.listening : label}
            onPointerDown={(e) => {
              e.preventDefault();
              if (listening) return stop();
              pressedAt.current = performance.now();
              start();
            }}
            onPointerUp={() => {
              // Held down: releasing ends it. A quick tap keeps listening until you pause.
              if (listening && performance.now() - pressedAt.current > 450) stop();
            }}
            onKeyDown={(e) => {
              if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
                e.preventDefault();
                if (listening) stop();
                else start();
              }
            }}
            onContextMenu={(e) => e.preventDefault()}
            className={`group relative flex min-h-14 flex-1 touch-none select-none items-center gap-3 overflow-hidden rounded-full py-1.5 pl-1.5 pr-5 text-left font-semibold transition-all duration-300 disabled:opacity-50 ${
              listening ? 'bg-ink text-paper shadow-[0_10px_30px_-10px_rgb(20_20_20/0.6)]' : 'bg-ink text-paper hover:-translate-y-0.5 hover:shadow-[0_10px_24px_-12px_rgb(20_20_20/0.55)]'
            }`}
          >
            <span
              className={`relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-haldi text-ink transition-transform duration-300 ${
                listening ? 'scale-110' : 'group-hover:scale-105'
              }`}
            >
              {listening && <span className="absolute inset-0 animate-ping rounded-full bg-haldi/60" aria-hidden="true" />}
              <span className="relative">
                <MicIcon />
              </span>
            </span>
            {listening ? (
              <>
                <span className="h-9 flex-1 text-haldi">
                  <LiveWaveform stream={stream} active speaking={speaking} bars={26} />
                </span>
                <span className="shrink-0 text-sm text-paper/80">{S.tapToStop}</span>
              </>
            ) : (
              <span className="flex-1">{label}</span>
            )}
          </button>
        )}
        {supported && (
          <button
            type="button"
            onClick={() => setTyping(!typing)}
            aria-pressed={typing}
            aria-label={S.typeInstead}
            className={`min-h-14 min-w-14 rounded-full border text-lg transition-colors hover:border-ink ${typing ? 'border-ink bg-card' : 'border-line bg-card text-muted'}`}
          >
            ⌨
          </button>
        )}
      </div>
      {listening && (
        <p aria-live="polite" className="hb-rise min-h-6 px-4 text-base text-ink">
          {interim || <span className="text-muted">{S.speakNow}</span>}
          <span className="ml-0.5 inline-block h-4 w-0.5 translate-y-0.5 animate-pulse bg-ink" aria-hidden="true" />
        </p>
      )}
      {showText && (
        <form onSubmit={submit} className="hb-rise flex gap-2">
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={placeholder}
            aria-label={placeholder}
            disabled={disabled}
            className="min-h-12 flex-1 rounded-xl border border-line bg-card px-3 text-base transition-colors focus:border-ink"
          />
          <button type="submit" disabled={disabled} className="min-h-12 rounded-xl bg-ink px-4 font-semibold text-paper transition-transform active:scale-95">
            {S.send}
          </button>
        </form>
      )}
      {error === 'not-allowed' && <p className="text-sm text-dead">{S.speechMicBlocked}</p>}
      {error === 'network' && <p className="text-sm text-dead">{S.speechNetwork}</p>}
      {error === 'no-speech' && <p className="text-sm text-muted">{S.speechNothingHeard}</p>}
      {error === 'other' && <p className="text-sm text-dead">{S.speechOther}</p>}
    </div>
  );
}

export function MicIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" aria-hidden="true">
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
    </svg>
  );
}

/** A heartbeat line that scrolls while the mic is listening. */
export function HeartbeatLine({ color = 'currentColor' }: { color?: string }) {
  // Two identical beats, 220 units apart, so scrolling by half loops seamlessly.
  const d =
    'M0 32 H30 L36 22 L42 52 L48 8 L54 56 L60 32 H100 L104 26 L108 38 L112 32 H150 L156 4 L162 60 L168 14 L174 50 L180 32 H220 ' +
    'H250 L256 22 L262 52 L268 8 L274 56 L280 32 H320 L324 26 L328 38 L332 32 H370 L376 4 L382 60 L388 14 L394 50 L400 32 H440';
  return (
    <svg className="hb-scroll absolute left-0 top-0 h-full" width="440" viewBox="0 0 440 64" preserveAspectRatio="none">
      <path d={d} fill="none" stroke={color} strokeWidth="4" strokeLinejoin="round" />
    </svg>
  );
}
