import { useMemo, type MouseEvent } from 'react';
import { WAVEFORM } from '@thahaka/shared/config';
import { mmss, S } from '@thahaka/shared/strings';
import type { Joke, Laugh } from '@thahaka/shared/types';
import { buildWaveform, type WaveBar } from '@thahaka/shared/waveform';

type Span = { start: number; end: number };

function barClass(b: WaveBar, played: boolean | null) {
  if (b.kind === 'laugh') return played === false ? 'bg-haldi/60' : 'bg-haldi';
  if (b.kind === 'maybe') return 'bg-haldi/40';
  if (b.kind === 'dead') return played === false ? 'bg-tomato/25' : 'bg-tomato/55';
  return played === null ? 'bg-ink/70' : played ? 'bg-ink' : 'bg-ink/25';
}

/**
 * The report's waveform: the set as audio, talking in ink, laughs in turmeric, dead air in tomato.
 * Numbered pins sit on each joke's biggest laugh; tap a pin to pick the joke, or anywhere to play from there.
 */
export function SetWaveform({
  durationSec,
  laughs,
  jokes,
  deadZones,
  speech,
  peaks,
  peaksPerSec,
  currentTime,
  selected,
  onPick,
  onSeek,
}: {
  durationSec: number;
  laughs: Laugh[];
  jokes: Joke[];
  deadZones: { start: number; end: number; duration: number }[];
  speech?: Span[];
  peaks?: number[];
  peaksPerSec?: number;
  currentTime?: number;
  selected?: number;
  onPick?: (jokeIndex: number) => void;
  onSeek?: (t: number) => void;
}) {
  const dur = Math.max(durationSec, 1);
  const n = WAVEFORM.reportBars;
  const wf = useMemo(
    () => buildWaveform(dur, n, { laughs, deadZones, speech, peaks, peaksPerSec }),
    [dur, n, laughs, deadZones, speech, peaks, peaksPerSec],
  );
  const pins = jokes
    .map((j) => {
      const idx = j.laughIds.map((id) => wf.tips[id]).filter((i): i is number => i !== undefined);
      if (!idx.length) return null;
      const top = idx.reduce((a, b) => (wf.bars[b]!.amp > wf.bars[a]!.amp ? b : a));
      return { index: j.index, title: j.title, x: ((top + 0.5) / n) * 100, amp: wf.bars[top]!.amp };
    })
    .filter((p): p is NonNullable<typeof p> => !!p);
  const longest = deadZones.reduce<(typeof deadZones)[number] | null>((a, z) => (!a || z.duration > a.duration ? z : a), null);
  const playing = currentTime !== undefined && currentTime > 0;

  const seekAt = (e: MouseEvent<HTMLDivElement>) => {
    if (!onSeek) return;
    const box = e.currentTarget.getBoundingClientRect();
    onSeek(Math.max(0, Math.min(1, (e.clientX - box.left - 12) / (box.width - 24))) * dur);
  };

  return (
    <section aria-label={S.timeline} className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between">
        <h2 className="text-sm font-bold">{S.timeline}</h2>
        <span className="label-mono text-muted">{mmss(dur)}</span>
      </div>
      <div
        className={`chunky relative h-44 select-none overflow-hidden rounded-2xl bg-card ${onSeek ? 'cursor-pointer' : ''}`}
        onClick={seekAt}
        role="img"
        aria-label={`${laughs.length} laughs, ${deadZones.length} ${S.deadZones}, over ${mmss(dur)}`}
      >
        {deadZones.map((z) => (
          <span
            key={z.start}
            aria-hidden="true"
            className="absolute inset-y-0 bg-[repeating-linear-gradient(135deg,rgb(238_75_43/0.07)_0_6px,transparent_6px_12px)]"
            style={{ left: `${(z.start / dur) * 100}%`, width: `${((z.end - z.start) / dur) * 100}%` }}
          />
        ))}
        <span aria-hidden="true" className="absolute inset-x-3 top-1/2 h-px bg-line" />
        <div aria-hidden="true" className="absolute inset-x-3 inset-y-7 flex items-center gap-[0.45%]">
          {wf.bars.map((b, i) => {
            const played = playing ? ((i + 0.5) / n) * dur <= currentTime! : null;
            return (
              <span
                key={i}
                className={`wave-bar flex-1 rounded-full transition-colors duration-200 ${barClass(b, played)}`}
                style={{ height: `${b.amp * 100}%`, animationDelay: `${i * 8}ms` }}
              />
            );
          })}
        </div>
        {longest && (
          <span
            className="pointer-events-none absolute bottom-1.5 rounded-full bg-card/90 px-1.5 text-[11px] font-medium text-dead"
            style={{ left: `calc(${(longest.start / dur) * 100}% + 12px)` }}
          >
            {S.flatline(Math.round(longest.duration))}
          </span>
        )}
        {playing && (
          <span aria-hidden="true" className="pointer-events-none absolute inset-y-2 w-0.5 rounded-full bg-tomato" style={{ left: `calc(12px + (100% - 24px) * ${currentTime! / dur})` }}>
            <span className="absolute -left-[3px] -top-1 h-2 w-2 rounded-full bg-tomato" />
          </span>
        )}
        {pins.map((p, i) => (
          <button
            key={p.index}
            type="button"
            aria-label={`${S.jokes} ${p.index}: ${p.title}`}
            aria-pressed={selected === p.index}
            title={p.title}
            onClick={(e) => {
              e.stopPropagation();
              onPick?.(p.index);
            }}
            className={`hb-pin absolute flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold shadow-md transition-colors before:absolute before:-inset-3 before:content-[''] ${
              selected === p.index ? 'bg-haldi text-ink ring-4 ring-haldi/30' : 'bg-ink text-paper ring-2 ring-card hover:bg-haldi hover:text-ink'
            }`}
            // Centre the pin just above its bar: the bar area is inset 28px top and bottom, bars grow from the middle.
            style={{
              left: `calc(12px + (100% - 24px) * ${p.x / 100})`,
              top: `max(14px, calc(28px + (100% - 56px) * ${(1 - p.amp) / 2} - 14px))`,
              animationDelay: `${0.5 + i * 0.12}s`,
            }}
          >
            {p.index}
          </button>
        ))}
      </div>
      <div className="flex items-center justify-between gap-3 px-1">
        <ul className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted" aria-hidden="true">
          <li className="flex items-center gap-1.5"><span className="h-2.5 w-1 rounded-full bg-ink/70" />{S.legendTalk}</li>
          <li className="flex items-center gap-1.5"><span className="h-2.5 w-1 rounded-full bg-haldi" />{S.legendLaugh}</li>
          <li className="flex items-center gap-1.5"><span className="h-2.5 w-1 rounded-full bg-tomato/55" />{S.legendDead}</li>
        </ul>
        <span className="label-mono shrink-0 text-muted">0:00 – {mmss(dur)}</span>
      </div>
      <p className="px-1 text-xs text-muted">{S.tapAPeak}</p>
    </section>
  );
}

/** A small waveform for set cards on Home. */
export function MiniWave({ durationSec, laughs }: { durationSec: number; laughs: Laugh[] }) {
  const wf = useMemo(() => buildWaveform(durationSec, WAVEFORM.cardBars, { laughs }), [durationSec, laughs]);
  return (
    <div aria-hidden="true" className="mt-3 flex h-8 items-center gap-[0.5%]">
      {wf.bars.map((b, i) => (
        <span key={i} className={`wave-bar flex-1 rounded-full ${b.kind === 'laugh' ? 'bg-haldi' : 'bg-ink/35'}`} style={{ height: `${b.amp * 100}%`, animationDelay: `${i * 6}ms` }} />
      ))}
    </div>
  );
}
