import { useRef } from 'react';
import { RECORDER } from '@thahaka/shared/config';
import { S } from '@thahaka/shared/strings';

const [CHUCKLE, LAUGH, BIG] = RECORDER.meterZones as [number, number, number];

function litColor(f: number) {
  if (f >= BIG) return 'bg-[#ff6b57] shadow-[0_0_12px_rgb(255_107_87/0.7)]';
  if (f >= LAUGH) return 'bg-haldi shadow-[0_0_10px_rgb(255_194_26/0.6)]';
  if (f >= CHUCKLE) return 'bg-haldi/60';
  return 'bg-paper/70';
}

/**
 * The record screen's laugh meter: a stepped LED bar, quiet on the left to a big laugh on the right,
 * with a peak marker that holds for a moment so a laugh is still readable from the stage.
 */
export function LaughMeter({ meter }: { meter: number }) {
  const n = RECORDER.meterSegments;
  const peak = useRef({ v: 0, t: 0 });
  const now = performance.now();
  if (meter >= peak.current.v) peak.current = { v: meter, t: now };
  else if (now - peak.current.t > 900) peak.current.v = Math.max(meter, peak.current.v - 0.04);
  const lit = Math.round(meter * n);
  const peakSeg = Math.min(n - 1, Math.round(peak.current.v * n) - 1);
  const zones = [
    { at: 0, label: S.meterQuiet },
    { at: CHUCKLE, label: S.strength.Chuckle },
    { at: LAUGH, label: S.strength.Laugh },
    { at: BIG, label: S.strength.Big },
  ];
  const zone = zones.filter((z) => meter >= z.at).length - 1;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between text-xs">
        <span className="font-semibold uppercase tracking-[0.2em] text-paper/60">{S.laughMeter}</span>
        <span className={`font-bold transition-colors ${zone >= 2 ? 'text-haldi' : 'text-paper/70'}`}>{zones[zone]!.label}</span>
      </div>
      <div
        className="flex h-14 items-end gap-[3px]"
        role="meter"
        aria-label={S.laughMeter}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(meter * 100)}
        aria-valuetext={zones[zone]!.label}
      >
        {Array.from({ length: n }, (_, i) => {
          const f = (i + 0.5) / n;
          const on = i < lit;
          return (
            <span
              key={i}
              className={`flex-1 rounded-[3px] transition-[background-color,box-shadow] duration-100 ${
                on ? litColor(f) : i === peakSeg ? 'bg-paper/80' : 'bg-paper/[0.08]'
              }`}
              style={{ height: `${30 + 70 * (i / (n - 1))}%` }}
            />
          );
        })}
      </div>
      <div className="relative h-4 text-[11px] text-paper/45" aria-hidden="true">
        {zones.map((z, i) => (
          <span
            key={z.label}
            className={`absolute top-0 border-l border-paper/20 pl-1 transition-colors ${i === zone ? 'font-semibold text-paper' : ''}`}
            style={{ left: `${z.at * 100}%` }}
          >
            {z.label}
          </span>
        ))}
      </div>
    </div>
  );
}
