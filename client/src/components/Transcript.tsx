import { useState } from 'react';
import { mmss, S } from '@thahaka/shared/strings';
import type { Segment } from '@thahaka/shared/types';
import type { SelectedWord } from '../voice/execute';

/** Transcript timeline (PRD §6 Step 7, §7.5): Roman script by default, original-script toggle, tap a line to seek. */
export function Transcript({
  segments,
  currentTime,
  onSeek,
  deadZones = [],
  selectedWord = null,
  onSelectWord,
}: {
  segments: Segment[];
  selectedWord?: SelectedWord | null;
  /** When set, a "Word fix" toggle lets the user tap a word to correct by voice (PRD Step 7/8). */
  onSelectWord?: (w: SelectedWord | null) => void;
  deadZones?: { start: number; end: number }[];
  currentTime?: number;
  onSeek?: (t: number) => void;
}) {
  const [original, setOriginal] = useState(false);
  const [fixing, setFixing] = useState(false);
  const hasRoman = segments.some((s) => s.textRoman);

  return (
    <section className="rounded-xl border border-line bg-panel p-4" aria-label="Transcript">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="font-semibold">Transcript</h2>
        <div className="flex gap-2">
        {onSelectWord && (
          <button
            type="button"
            onClick={() => {
              setFixing(!fixing);
              setOriginal(false);
              onSelectWord(null);
            }}
            className={`min-h-10 rounded-full border px-3 text-xs ${fixing ? 'border-haldi text-ochre' : 'border-line text-muted'}`}
            aria-pressed={fixing}
          >
            {S.wordFix}
          </button>
        )}
        {hasRoman && !fixing && (
          <button
            type="button"
            onClick={() => setOriginal(!original)}
            className="min-h-10 rounded-full border border-line px-3 text-xs text-muted"
            aria-pressed={original}
          >
            {original ? 'Roman' : 'Original script'}
          </button>
        )}
        </div>
      </div>
      {fixing && <p className="mb-2 text-xs text-ochre">Galat word pe tap karo, phir 🎤 pe bolo: “galat hai, … bola tha”.</p>}
      <ol className="flex flex-col gap-1">
        {segments.map((s) => {
          const active = currentTime !== undefined && currentTime >= s.start && currentTime < s.end;
          const dead = deadZones.some((z) => s.start < z.end && s.end > z.start);
          if (s.status === 'skipped') return null; // laughter or silence: shown as laugh bars instead
          const text = s.status === 'untranscribed' ? '(untranscribed)' : (original ? s.text : (s.textRoman ?? s.text)) || '…';
          if (fixing && s.status === 'ok')
            return (
              <li key={s.id} className="px-2 py-1">
                <span className="mr-2 text-xs tabular-nums text-muted">{mmss(s.start)}</span>
                {text.split(/\s+/).map((w, i) => {
                  const on = selectedWord?.segmentId === s.id && selectedWord.index === i;
                  return (
                    <button
                      key={i}
                      type="button"
                      aria-pressed={on}
                      onClick={() => onSelectWord?.(on ? null : { segmentId: s.id, index: i, word: w })}
                      className={`mr-1 rounded px-0.5 ${on ? 'bg-haldi text-ink' : 'underline decoration-line decoration-dotted underline-offset-4'}`}
                    >
                      {w}
                    </button>
                  );
                })}
              </li>
            );
          return (
            <li key={s.id}>
              <button
                type="button"
                disabled={!onSeek}
                onClick={() => onSeek?.(s.start)}
                className={`w-full rounded-lg border-l-2 px-2 py-1 text-left disabled:cursor-default ${dead ? 'border-dead bg-dead/5' : 'border-transparent'} ${active ? 'bg-haldi/15' : ''}`}
              >
                <span className="mr-2 text-xs tabular-nums text-muted">{mmss(s.start)}</span>
                <span className={s.status === 'untranscribed' ? 'italic text-muted' : ''}>{text}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
