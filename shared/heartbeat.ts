// The report's "laugh heartbeat": the set as one line. Laughs are spikes (taller = longer and louder),
// talking is a small wiggle, and dead zones are perfectly flat. Pure geometry so it can be tested.
import { HEARTBEAT as H, METRICS } from './config';
import type { Laugh } from './types';

type LaughLike = Pick<Laugh, 'id' | 'start' | 'end' | 'peakDbAboveRoom' | 'uncertain' | 'confirmed'>;

export interface Heartbeat {
  /** Main line: certain/confirmed laughs as spikes. */
  path: string;
  /** Unconfirmed uncertain laughs, drawn dashed over the baseline. */
  uncertainPath: string;
  /** Spike tip for each laugh id that is drawn, in viewBox units. */
  peaks: Record<string, { x: number; y: number }>;
}

export function laughAmp(l: Pick<Laugh, 'start' | 'end' | 'peakDbAboveRoom'>): number {
  const db = Math.max(0, Math.min(METRICS.peakDbClamp, l.peakDbAboveRoom));
  return Math.min(H.maxAmp, H.baseAmp + (l.end - l.start) * H.ampPerSec + db * H.ampPerDb);
}

const r = (n: number) => Math.round(n * 10) / 10;

export function buildHeartbeat(durationSec: number, laughs: LaughLike[], deadZones: { start: number; end: number }[] = []): Heartbeat {
  const dur = Math.max(durationSec, 1);
  const x = (t: number) => r((Math.max(0, Math.min(dur, t)) / dur) * H.width);
  const inDead = (t: number) => deadZones.some((z) => t > z.start && t < z.end);
  const shown = laughs.filter((l) => l.confirmed !== false).sort((a, b) => a.start - b.start);
  const solid = shown.filter((l) => l.confirmed === true || !l.uncertain);
  const unsure = shown.filter((l) => l.confirmed === null && l.uncertain);

  const pts: [number, number][] = [[0, H.baseline]];
  const peaks: Heartbeat['peaks'] = {};
  let t = 0;
  let k = 0;
  for (const l of solid) {
    // Small wiggle while talking, up to this laugh; flat inside dead zones.
    for (let w = t + H.wiggleStepSec; w < l.start - 0.3; w += H.wiggleStepSec) {
      if (!inDead(w)) pts.push([x(w), H.baseline - (k++ % 2 ? H.wiggleAmp : -H.wiggleAmp / 2)]);
      else pts.push([x(w), H.baseline]);
    }
    const amp = laughAmp(l);
    const d = Math.max(l.end - l.start, 0.2);
    const tip: [number, number] = [x(l.start + d * 0.2), r(H.baseline - amp)];
    pts.push([x(l.start), H.baseline], tip, [x(l.start + d * 0.55), r(H.baseline - amp * 0.45)], [x(l.end), H.baseline]);
    peaks[l.id] = { x: tip[0], y: tip[1] };
    t = l.end;
  }
  for (let w = t + H.wiggleStepSec; w < dur; w += H.wiggleStepSec) pts.push([x(w), inDead(w) ? H.baseline : H.baseline - (k++ % 2 ? H.wiggleAmp : -H.wiggleAmp / 2)]);
  pts.push([H.width, H.baseline]);

  const uncertainPath = unsure
    .map((l) => {
      const amp = laughAmp(l) * 0.7;
      const d = Math.max(l.end - l.start, 0.2);
      const tipX = x(l.start + d * 0.2);
      peaks[l.id] = { x: tipX, y: r(H.baseline - amp) };
      return `M${x(l.start)} ${H.baseline} L${tipX} ${r(H.baseline - amp)} L${x(l.end)} ${H.baseline}`;
    })
    .join(' ');

  return { path: 'M' + pts.map(([a, b]) => `${a} ${b}`).join(' L'), uncertainPath, peaks };
}
