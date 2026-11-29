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
        <p role="status" className="rounded-lg bg-haldi/15 px-3 py-2 text-sm text-haldi">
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
            className={`flex min-h-14 flex-1 touch-none select-none items-center justify-center gap-2 rounded-2xl px-4 text-lg font-semibold transition disabled:opacity-50 ${
              listening ? 'scale-[1.02] bg-dead text-white' : 'bg-panel text-neutral-100 ring-1 ring-line'
            }`}
          >
            <span aria-hidden>🎤</span> {listening ? S.listening : label}
          </button>
        )}
        {supported && (
          <button
            type="button"
            onClick={() => setTyping(!typing)}
            aria-pressed={typing}
            aria-label={S.typeInstead}
            className="min-h-14 min-w-14 rounded-2xl bg-panel text-xl ring-1 ring-line"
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
            className="min-h-12 flex-1 rounded-xl border border-line bg-ink px-3 text-base"
          />
          <button type="submit" disabled={disabled} className="min-h-12 rounded-xl bg-haldi px-4 font-semibold text-ink">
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
