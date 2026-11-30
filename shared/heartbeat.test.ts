import { describe, expect, it } from 'vitest';
import { HEARTBEAT } from './config';
import { buildHeartbeat, laughAmp } from './heartbeat';

const laugh = (id: string, start: number, end: number, extra: Partial<{ peakDbAboveRoom: number; uncertain: boolean; confirmed: boolean | null }> = {}) => ({
  id, start, end, peakDbAboveRoom: 10, uncertain: false, confirmed: null as boolean | null, ...extra,
});

describe('laughAmp', () => {
  it('grows with duration and loudness, capped', () => {
    expect(laughAmp({ start: 0, end: 1, peakDbAboveRoom: 0 })).toBeLessThan(laughAmp({ start: 0, end: 3, peakDbAboveRoom: 0 }));
    expect(laughAmp({ start: 0, end: 1, peakDbAboveRoom: 2 })).toBeLessThan(laughAmp({ start: 0, end: 1, peakDbAboveRoom: 15 }));
    expect(laughAmp({ start: 0, end: 60, peakDbAboveRoom: 40 })).toBe(HEARTBEAT.maxAmp);
  });
});

describe('buildHeartbeat', () => {
  it('puts a spike tip for each laugh, in time order, inside the viewBox', () => {
    const hb = buildHeartbeat(100, [laugh('b', 60, 62), laugh('a', 10, 15)]);
    expect(hb.peaks.a!.x).toBeLessThan(hb.peaks.b!.x);
    expect(hb.peaks.a!.y).toBeLessThan(hb.peaks.b!.y); // longer laugh = taller spike
    for (const p of Object.values(hb.peaks)) {
      expect(p.x).toBeGreaterThanOrEqual(0);
      expect(p.x).toBeLessThanOrEqual(HEARTBEAT.width);
      expect(p.y).toBeGreaterThan(0);
    }
    expect(hb.path.startsWith('M0 ')).toBe(true);
    expect(hb.path.endsWith(`${HEARTBEAT.width} ${HEARTBEAT.baseline}`)).toBe(true);
  });

  it('drops rejected laughs and dashes unconfirmed uncertain ones', () => {
    const hb = buildHeartbeat(100, [laugh('r', 10, 12, { confirmed: false }), laugh('u', 30, 32, { uncertain: true })]);
    expect(hb.peaks.r).toBeUndefined();
    expect(hb.peaks.u).toBeDefined();
    expect(hb.uncertainPath).toMatch(/^M300 /);
  });

  it('is flat inside dead zones', () => {
    const hb = buildHeartbeat(100, [laugh('a', 5, 6), laugh('b', 95, 96)], [{ start: 10, end: 90 }]);
    const ys = hb.path
      .slice(1)
      .split(' L')
      .map((p) => p.split(' ').map(Number) as [number, number])
      .filter(([px]) => px > 110 && px < 890)
      .map(([, y]) => y);
    expect(ys.length).toBeGreaterThan(0);
    expect(new Set(ys)).toEqual(new Set([HEARTBEAT.baseline]));
  });
});
