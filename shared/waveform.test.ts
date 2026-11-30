import { describe, expect, it } from 'vitest';
import { WAVEFORM } from './config';
import { buildWaveform, laughStrength } from './waveform';

const laugh = (id: string, start: number, end: number, extra: Partial<{ peakDbAboveRoom: number; uncertain: boolean; confirmed: boolean | null }> = {}) => ({
  id, start, end, peakDbAboveRoom: 10, uncertain: false, confirmed: null as boolean | null, ...extra,
});

describe('laughStrength', () => {
  it('grows with length and loudness, within 0.55..1', () => {
    expect(laughStrength({ start: 0, end: 0.5, peakDbAboveRoom: 0 })).toBeLessThan(laughStrength({ start: 0, end: 3, peakDbAboveRoom: 0 }));
    expect(laughStrength({ start: 0, end: 60, peakDbAboveRoom: 99 })).toBe(1);
    expect(laughStrength({ start: 0, end: 0, peakDbAboveRoom: 0 })).toBe(0.55);
  });
});

describe('buildWaveform (stand-in)', () => {
  const wf = buildWaveform(100, 100, { laughs: [laugh('a', 20, 24, { peakDbAboveRoom: 18 }), laugh('x', 50, 52, { confirmed: false })], deadZones: [{ start: 60, end: 100 }] });

  it('makes n bars, every one visible and at most full height', () => {
    expect(wf.bars).toHaveLength(100);
    for (const b of wf.bars) expect(b.amp).toBeGreaterThanOrEqual(WAVEFORM.minAmp), expect(b.amp).toBeLessThanOrEqual(1);
  });

  it('marks laughs, dead zones and talking, and laughs stand out', () => {
    expect(wf.bars[21]!.kind).toBe('laugh');
    expect(wf.bars[70]!.kind).toBe('dead');
    expect(wf.bars[10]!.kind).toBe('speech');
    const talk = Math.max(...wf.bars.filter((b) => b.kind === 'speech').map((b) => b.amp));
    expect(wf.bars[wf.tips.a!]!.amp).toBeGreaterThan(talk);
    expect(Math.max(...wf.bars.filter((b) => b.kind === 'dead').map((b) => b.amp))).toBeLessThan(0.2);
  });

  it('skips rejected laughs and puts the tip inside the laugh', () => {
    expect(wf.tips.x).toBeUndefined();
    expect(wf.tips.a).toBeGreaterThanOrEqual(20);
    expect(wf.tips.a).toBeLessThanOrEqual(24);
  });

  it('is stable: the same set draws the same', () => {
    expect(buildWaveform(100, 100, { laughs: [laugh('a', 20, 24)] })).toEqual(buildWaveform(100, 100, { laughs: [laugh('a', 20, 24)] }));
  });

  it('shows short laughs that fall between bar centres, and draws uncertain ones as maybe', () => {
    const w = buildWaveform(100, 10, { laughs: [laugh('s', 11, 11.5), laugh('u', 55, 58, { uncertain: true })] });
    expect(w.bars[1]!.kind).toBe('laugh');
    expect(w.bars[5]!.kind).toBe('maybe');
  });
});

describe('buildWaveform (real peaks)', () => {
  it('follows the recording, scaled so a single spike does not flatten the rest', () => {
    const peaks = Array.from({ length: 200 }, (_, i) => (i === 150 ? 1 : i >= 100 ? 0.4 : 0.1));
    const w = buildWaveform(10, 10, { laughs: [], peaks, peaksPerSec: 20 });
    expect(w.bars[2]!.amp).toBeLessThan(w.bars[7]!.amp);
    expect(w.bars[7]!.amp).toBe(1);
  });
});
