// The report's set waveform: one bar per slice of time, drawn like an audio editor. It uses the recording's real
// peaks when the analysis kept them; otherwise (the demo set, old sets) a stable stand-in shaped by talking, laughs
// and dead zones, so every set draws the same way each time. Pure so it can be tested.
import { METRICS, WAVEFORM as W } from './config';
import type { Laugh } from './types';

export type BarKind = 'speech' | 'laugh' | 'maybe' | 'dead';
export interface WaveBar {
  /** 0..1 of the half-height. */
  amp: number;
  kind: BarKind;
}
type LaughLike = Pick<Laugh, 'id' | 'start' | 'end' | 'peakDbAboveRoom' | 'uncertain' | 'confirmed'>;
interface Span {
  start: number;
  end: number;
}

/** Stable 0..1 noise for bar i. */
const noise = (i: number) => {
  const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};
const inside = (t: number, s: Span) => t >= s.start && t < s.end;

/** 0.55..1: longer and louder laughs draw taller. */
export function laughStrength(l: Pick<Laugh, 'start' | 'end' | 'peakDbAboveRoom'>): number {
  const db = Math.max(0, Math.min(METRICS.peakDbClamp, l.peakDbAboveRoom)) / METRICS.peakDbClamp;
  const len = Math.min(1, (l.end - l.start) / W.fullLaughSec);
  return 0.55 + 0.45 * Math.max(db, len);
}

export function buildWaveform(
  durationSec: number,
  n: number,
  opts: { laughs: LaughLike[]; deadZones?: Span[]; speech?: Span[]; peaks?: number[]; peaksPerSec?: number },
): { bars: WaveBar[]; tips: Record<string, number> } {
  const dur = Math.max(durationSec, 1);
  const slice = dur / n;
  const shown = opts.laughs.filter((l) => l.confirmed !== false);
  const solid = shown.filter((l) => l.confirmed === true || !l.uncertain);
  const unsure = shown.filter((l) => l.confirmed === null && l.uncertain);
  const dead = opts.deadZones ?? [];
  const speech = opts.speech?.length ? opts.speech : null;

  const real = opts.peaks?.length && opts.peaksPerSec ? opts.peaks : null;
  // Scale between the recording's quiet floor and its loud ceiling, so compressed audio still shows its shape.
  let ref = 1;
  let floor = 0;
  if (real) {
    const sorted = [...real].sort((a, b) => a - b);
    ref = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * W.normPercentile))] || 1;
    floor = Math.min(sorted[Math.floor(sorted.length * W.floorPercentile)] ?? 0, ref * 0.9);
  }

  const bars: WaveBar[] = [];
  for (let i = 0; i < n; i++) {
    const t0 = i * slice;
    const t = t0 + slice / 2;
    const hit = solid.find((l) => inside(t, l) || (l.start >= t0 && l.start < t0 + slice));
    const maybe = hit ? undefined : unsure.find((l) => inside(t, l));
    const kind: BarKind = hit ? 'laugh' : maybe ? 'maybe' : dead.some((z) => inside(t, z)) ? 'dead' : 'speech';

    let amp: number;
    if (real) {
      const a = Math.floor(t0 * opts.peaksPerSec!);
      const b = Math.max(a + 1, Math.floor((t0 + slice) * opts.peaksPerSec!));
      let m = 0;
      for (let k = a; k < Math.min(b, real.length); k++) m = Math.max(m, real[k]!);
      amp = Math.min(1, Math.max(0, (m - floor) / (ref - floor)) ** 1.4);
    } else if (hit || maybe) {
      const l = (hit ?? maybe)!;
      const p = Math.max(0, Math.min(1, (t - l.start) / Math.max(l.end - l.start, 0.2)));
      // A laugh bursts, then tails off.
      const env = p < 0.15 ? 0.6 + (p / 0.15) * 0.4 : 1 - 0.55 * ((p - 0.15) / 0.85);
      amp = laughStrength(l) * env * (0.82 + 0.18 * noise(i)) * (maybe ? 0.6 : 1);
    } else if (kind === 'dead' || (speech && !speech.some((s) => inside(t, s)))) {
      amp = 0.06 + 0.08 * noise(i);
    } else {
      // Talking: a busy middle band with syllable-like texture.
      amp = (0.2 + 0.26 * noise(i)) * (0.65 + 0.35 * Math.abs(Math.sin(t * 1.3 + noise(i + 7))));
    }
    bars.push({ amp: Math.max(W.minAmp, Math.round(amp * 1000) / 1000), kind });
  }

  const tips: Record<string, number> = {};
  for (const l of shown) {
    const a = Math.max(0, Math.min(n - 1, Math.floor(l.start / slice)));
    const b = Math.max(a, Math.min(n - 1, Math.floor(l.end / slice)));
    let best = a;
    for (let i = a; i <= b; i++) if (bars[i]!.amp > bars[best]!.amp) best = i;
    tips[l.id] = best;
  }
  return { bars, tips };
}
