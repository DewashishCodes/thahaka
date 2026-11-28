import { useState } from 'react';
import { mmss } from '@thahaka/shared/strings';
import type { Segment } from '@thahaka/shared/types';

/** Transcript timeline (PRD §6 Step 7, §7.5): Roman script by default, original-script toggle, tap a line to seek. */
export function Transcript({
  segments,
  currentTime,
  onSeek,
  deadZones = [],
}: {
  segments: Segment[];
  deadZones?: { start: number; end: number }[];
  currentTime?: number;
  onSeek?: (t: number) => void;
}) {
  const [original, setOriginal] = useState(false);
  const hasRoman = segments.some((s) => s.textRoman);

  return (
    <section className="rounded-xl border border-line bg-panel p-4" aria-label="Transcript">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="font-semibold">Transcript</h2>
        {hasRoman && (
          <button
            type="button"
            onClick={() => setOriginal(!original)}
            className="rounded-full border border-line px-3 py-1 text-xs text-muted"
            aria-pressed={original}
          >
            {original ? 'Roman' : 'Original script'}
          </button>
        )}
      </div>
      <ol className="flex flex-col gap-1">
        {segments.map((s) => {
          const active = currentTime !== undefined && currentTime >= s.start && currentTime < s.end;
          const dead = deadZones.some((z) => s.start < z.end && s.end > z.start);
          if (s.status === 'skipped') return null; // laughter or silence: shown as laugh bars instead
          const text = s.status === 'untranscribed' ? '(untranscribed)' : (original ? s.text : (s.textRoman ?? s.text)) || '…';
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
