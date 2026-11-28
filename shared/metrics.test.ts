import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  countsAsLaugh,
  deadZones,
  isLowConfidence,
  laughScore,
  laughsPerMinute,
  scoreJokes,
  speechDetector,
  summarize,
} from './metrics';
import type { DemoBundle } from './types';

const L = (id: string, start: number, end: number, peak = 10, extra: Record<string, unknown> = {}) => ({
  id,
  start,
  end,
  peakDbAboveRoom: peak,
  kind: 'laugh' as const,
  uncertain: false,
  confirmed: null as boolean | null,
  ...extra,
});
const J = (index: number, laughIds: string[], isCrowdWork = false) => ({ index, title: `Joke ${index}`, laughIds, isCrowdWork });

describe('laughScore', () => {
  it('is duration × (1 + clamp(peak, 0, 20) / 10)', () => {
    expect(laughScore(L('a', 0, 2, 10))).toBeCloseTo(4);
    expect(laughScore(L('a', 0, 2, 35))).toBeCloseTo(6); // clamped at 20
    expect(laughScore(L('a', 0, 2, -5))).toBeCloseTo(2); // clamped at 0
  });
  it('rejected laughs score 0', () => {
    expect(laughScore(L('a', 0, 2, 10, { confirmed: false }))).toBe(0);
  });
});

describe('scoreJokes', () => {
  const laughs = [L('a', 0, 1, 10), L('b', 10, 13, 10), L('c', 20, 21, 0), L('d', 22, 22.9, 0), L('x', 30, 40, 20, { confirmed: false })];

  it('sums laugh scores per joke and divides by the night median', () => {
    const s = scoreJokes([J(1, ['a']), J(2, ['b']), J(3, ['c', 'd'])], laughs);
    expect(s.map((x) => x.score)).toEqual([2, 6, 1.9]);
    expect(s.map((x) => x.roomRelative)).toEqual([1, 3, 0.95]);
    expect(s[1]!.strength).toBe('Laugh');
    expect(s[2]!.laughSec).toBeCloseTo(1.9);
  });

  it('crowd-work jokes are scored but left out of the median', () => {
    const s = scoreJokes([J(1, ['a']), J(2, ['b'], true), J(3, ['c'])], laughs);
    expect(s.map((x) => x.roomRelative)).toEqual([1.33, 4, 0.67]); // median of [2, 1] = 1.5
  });

  it('n/a (null) when the median is 0', () => {
    expect(scoreJokes([J(1, ['x'])], laughs)[0]!.roomRelative).toBeNull();
  });

  it('strength is the strongest laugh in the joke', () => {
    const s = scoreJokes([J(1, ['a', 'big'])], [L('a', 0, 0.5), L('big', 1, 2, 5, { kind: 'applause' })]);
    expect(s[0]!.strength).toBe('Big');
  });
});

describe('laughs per minute', () => {
  it('uncertain laughs count only once confirmed; rejected never', () => {
    const laughs = [L('a', 0, 1), L('b', 5, 6, 10, { uncertain: true }), L('c', 9, 10, 10, { uncertain: true, confirmed: true }), L('d', 12, 13, 10, { confirmed: false })];
    expect(laughs.map(countsAsLaugh)).toEqual([true, false, true, false]);
    expect(laughsPerMinute(laughs, 120)).toBe(1);
  });
});

describe('deadZones', () => {
  it('finds stretches over 45 s between laughs and from the start', () => {
    const zones = deadZones([L('a', 50, 52), L('b', 60, 61), L('c', 120, 122)], 200);
    expect(zones.map((z) => [z.start, z.end])).toEqual([
      [0, 50],
      [61, 120],
    ]);
  });

  it('no laughs at all: the whole set if speech was present', () => {
    expect(deadZones([], 100)).toHaveLength(1);
    expect(deadZones([], 30)).toHaveLength(0);
  });

  it('silence is not a dead zone', () => {
    expect(deadZones([L('a', 60, 61)], 100, [], () => false)).toHaveLength(0);
  });

  it('rejected laughs do not break a stretch', () => {
    expect(deadZones([L('a', 30, 31, 10, { confirmed: false }), L('b', 60, 61)], 100)[0]).toMatchObject({ start: 0, end: 60 });
  });

  it('carries the transcript of the stretch', () => {
    const segs = [{ start: 0, end: 30, text: 'pehla', status: 'ok' as const }, { start: 30, end: 50, text: 'doosra', status: 'ok' as const }];
    expect(deadZones([L('a', 50, 51)], 60, segs)[0]!.setupText).toBe('pehla doosra');
  });
});

describe('speechDetector', () => {
  it('uses transcript first, then YAMNet speech frames', () => {
    const frames = Array.from({ length: 100 }, (_, i) => ({ speech: i < 50 ? 0.9 : 0.05 }));
    const fromFrames = speechDetector([], frames, 1);
    expect(fromFrames(0, 40)).toBe(true);
    expect(fromFrames(60, 100)).toBe(false);
    expect(speechDetector([{ start: 70, end: 80, text: 'haan', status: 'ok' }], frames, 1)(60, 100)).toBe(true);
  });
});

describe('isLowConfidence', () => {
  const three = [L('a', 0, 1), L('b', 2, 3), L('c', 4, 5)];
  it('small crowd or fewer than 3 laughs', () => {
    expect(isLowConfidence(5, three)).toBe(true);
    expect(isLowConfidence(8, three)).toBe(false);
    expect(isLowConfidence(undefined, three)).toBe(false);
    expect(isLowConfidence(20, three.slice(0, 2))).toBe(true);
  });
});

describe('summarize on the demo bundle', () => {
  const demo = JSON.parse(fs.readFileSync(path.join(__dirname, '../client/public/demo/demo-set.json'), 'utf8')) as DemoBundle;
  const s = summarize({ durationSec: demo.set.durationSec, crowdSize: demo.set.crowdSize, jokes: demo.jokes, laughs: demo.laughs, segments: demo.segments });

  it('matches the stored scores', () => {
    expect(s.scores.map((x) => x.score)).toEqual(demo.jokes.map((j) => j.score));
    expect(s.scores.map((x) => x.strength)).toEqual(demo.jokes.map((j) => j.strength));
  });

  it('best joke, laughs per minute and dead zones', () => {
    expect(s.best).toMatchObject({ index: 3, title: 'Mummy ko lagta hai' });
    expect(s.laughsPerMinute).toBeCloseTo((5 / 330) * 60, 1); // the uncertain laugh doesn't count
    // Gaps over 45 s: 71.8-118.2, 125.4-205 (the long aunty setup) and 206.6-296.
    expect(s.deadZones.map((z) => [z.start, z.end])).toEqual([
      [71.8, 118.2],
      [125.4, 205],
      [206.6, 296],
    ]);
    expect(s.deadZones[1]!.setupText).toContain('Rishte wali aunty');
    expect(s.lowConfidence).toBe(false);
  });
});
