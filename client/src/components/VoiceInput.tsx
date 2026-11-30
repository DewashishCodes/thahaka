import { useState, type FormEvent } from 'react';
import { S } from '@thahaka/shared/strings';
import { useSpeech } from '../voice/useSpeech';

/**
 * Hold-to-talk 🎤 (PRD Step 8: tap and hold, speak, release). Without Web Speech (non-Chrome) it becomes a text box
 * with the "Voice commands need Chrome" banner (PRD §8). A ⌨ toggle lets anyone type instead.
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
  const { supported, listening, error, start, stop } = useSpeech(onText);
  const [typing, setTyping] = useState(false);
  const [draft, setDraft] = useState('');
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
        <p role="status" className="rounded-xl border-2 border-ink bg-haldi px-3 py-2 text-sm font-medium">
          {S.voiceNeedsChrome}
        </p>
      )}
      <div className="flex items-center gap-2">
        {supported && (
          <button
            type="button"
            disabled={disabled}
            aria-pressed={listening}
            aria-label={label}
            onPointerDown={(e) => {
              e.preventDefault();
              (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
              start();
            }}
            onPointerUp={stop}
            onPointerCancel={stop}
            onKeyDown={(e) => (e.key === ' ' || e.key === 'Enter') && !e.repeat && start()}
            onKeyUp={(e) => (e.key === ' ' || e.key === 'Enter') && stop()}
            onContextMenu={(e) => e.preventDefault()}
            className={`relative flex min-h-14 flex-1 touch-none select-none items-center gap-3 overflow-hidden rounded-full bg-ink py-1.5 pl-1.5 pr-5 text-left font-bold text-paper transition-transform disabled:opacity-50 ${
              listening ? 'scale-[1.02]' : ''
            }`}
          >
            <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-haldi text-ink ${listening ? 'hb-pulse' : ''}`}>
              <MicIcon />
            </span>
            {listening ? (
              <>
                <span className="relative h-8 flex-1 overflow-hidden" aria-hidden="true">
                  <HeartbeatLine />
                </span>
                <span className="shrink-0">{S.listening}</span>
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
            className={`min-h-14 min-w-14 rounded-full border-2 border-ink text-xl ${typing ? 'bg-haldi' : 'bg-card'}`}
          >
            ⌨
          </button>
        )}
      </div>
      {showText && (
        <form onSubmit={submit} className="flex gap-2">
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={placeholder}
            aria-label={placeholder}
            disabled={disabled}
            className="min-h-12 flex-1 rounded-xl border-2 border-ink bg-card px-3 text-base"
          />
          <button type="submit" disabled={disabled} className="min-h-12 rounded-xl border-2 border-ink bg-haldi px-4 font-bold text-ink">
            {S.send}
          </button>
        </form>
      )}
      {error === 'not-allowed' && <p className="text-sm text-dead">{S.speechMicBlocked}</p>}
      {error === 'network' && <p className="text-sm text-dead">{S.speechNetwork}</p>}
      {error === 'no-speech' && <p className="text-sm text-muted">{S.speechNothingHeard}</p>}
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
