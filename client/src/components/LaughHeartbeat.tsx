import { useMemo, type MouseEvent } from 'react';
import { HEARTBEAT as H } from '@thahaka/shared/config';
import { buildHeartbeat } from '@thahaka/shared/heartbeat';
import { mmss, S } from '@thahaka/shared/strings';
import type { Joke, Laugh } from '@thahaka/shared/types';

/**
 * The report's laugh line: the set drawn as a heartbeat. Spikes are laughs, a flat red stretch is a dead zone.
 * Numbered pins sit on each joke's biggest laugh; tap a pin to pick the joke, or anywhere to play from there.
 */
export function LaughHeartbeat({
  durationSec,
  laughs,
  jokes,
  deadZones,
  currentTime,
  selected,
  onPick,
  onSeek,
}: {
  durationSec: number;
  laughs: Laugh[];
  jokes: Joke[];
  deadZones: { start: number; end: number; duration: number }[];
  currentTime?: number;
  selected?: number;
  onPick?: (jokeIndex: number) => void;
  onSeek?: (t: number) => void;
}) {
  const dur = Math.max(durationSec, 1);
  const hb = useMemo(() => buildHeartbeat(dur, laughs, deadZones), [dur, laughs, deadZones]);
  const pins = jokes
    .map((j) => {
      const tips = j.laughIds.map((id) => hb.peaks[id]).filter((p): p is { x: number; y: number } => !!p);
      if (!tips.length) return null;
      const top = tips.reduce((a, b) => (b.y < a.y ? b : a));
      return { index: j.index, title: j.title, x: (top.x / H.width) * 100, y: (top.y / H.height) * 100 };
    })
    .filter((p): p is NonNullable<typeof p> => !!p);
  const longest = deadZones.reduce<(typeof deadZones)[number] | null>((a, z) => (!a || z.duration > a.duration ? z : a), null);

  const seekAt = (e: MouseEvent<HTMLDivElement>) => {
    if (!onSeek) return;
    const box = e.currentTarget.getBoundingClientRect();
    onSeek(((e.clientX - box.left) / box.width) * dur);
  };

  return (
    <section aria-label={S.timeline} className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between">
        <h2 className="text-sm font-bold">{S.timeline}</h2>
        <span className="label-mono text-muted">{mmss(dur)}</span>
      </div>
      <div
        className={`relative h-40 select-none ${onSeek ? 'cursor-pointer' : ''}`}
        onClick={seekAt}
        role="img"
        aria-label={`${laughs.length} laughs, ${deadZones.length} ${S.deadZones}, over ${mmss(dur)}`}
      >
        <svg viewBox={`0 0 ${H.width} ${H.height}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
          {deadZones.map((z) => (
            <rect key={z.start} x={(z.start / dur) * H.width} y={0} width={((z.end - z.start) / dur) * H.width} height={H.height} className="fill-tomato/[0.06]" />
          ))}
          <g className="hb-reveal">
            <path d={hb.path} fill="none" className="stroke-ink" strokeWidth={2} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
            {hb.uncertainPath && (
              <path d={hb.uncertainPath} fill="none" className="stroke-ink/40" strokeWidth={1.6} strokeDasharray="3 4" vectorEffect="non-scaling-stroke" />
            )}
            {deadZones.map((z) => (
              <path
                key={z.start}
                d={`M${(z.start / dur) * H.width} ${H.baseline} H${(z.end / dur) * H.width}`}
                className="stroke-tomato"
                strokeWidth={2.5}
                vectorEffect="non-scaling-stroke"
              />
            ))}
          </g>
          <path d={`M0 ${H.height - 4} H${H.width}`} className="stroke-line" strokeWidth={1} vectorEffect="non-scaling-stroke" />
        </svg>
        {longest && (
          <span className="pointer-events-none absolute text-[11px] text-dead/80" style={{ left: `${(longest.start / dur) * 100 + 1}%`, top: '74%' }}>
            {S.flatline(Math.round(longest.duration))}
          </span>
        )}
        {currentTime !== undefined && currentTime > 0 && (
          <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 w-0.5 bg-tomato" style={{ left: `${(currentTime / dur) * 100}%` }} />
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
            className={`hb-pin absolute flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold transition-colors before:absolute before:-inset-3 before:content-[''] ${
              selected === p.index ? 'bg-haldi text-ink ring-4 ring-haldi/30' : 'bg-ink text-paper ring-2 ring-paper hover:bg-haldi hover:text-ink'
            }`}
            style={{ left: `${p.x}%`, top: `${Math.max(p.y, 8)}%`, animationDelay: `${0.5 + i * 0.12}s` }}
          >
            {p.index}
          </button>
        ))}
      </div>
      <p className="text-xs text-muted">{S.tapAPeak}</p>
    </section>
  );
}
