import { describe, expect, it } from 'vitest';
import { planChunks } from './chunker';
import { CHUNKS, LAUGHS } from './config';
import type { FrameScores } from './laughs';

const BASE = -50;
const HOP = LAUGHS.hopSec;
const talk: FrameScores = { laugh: 0, applause: 0, speech: 0.95, db: -25 };
const pause: FrameScores = { laugh: 0, applause: 0, speech: 0.05, db: -49 };
const laughF: FrameScores = { laugh: 0.9, applause: 0, speech: 0.2, db: -30 };

/** n seconds of one frame type (rounded to whole hops). */
const secs = (n: number, f: FrameScores) => Array<FrameScores>(Math.round(n / HOP)).fill(f);
const dur = (frames: FrameScores[]) => frames.length * HOP;

describe('planChunks', () => {
  it('keeps one chunk for a short set with no laughs', () => {
    const f = secs(20, talk);
    expect(planChunks(f, [], BASE, dur(f))).toEqual([{ start: 0, end: dur(f), skip: false }]);
  });

  it('never exceeds 28 s and cuts hard when there is no pause', () => {
    const f = secs(70, talk);
    const chunks = planChunks(f, [], BASE, dur(f));
    expect(chunks.every((c) => c.end - c.start <= CHUNKS.maxSec + 1e-9)).toBe(true);
    expect(chunks[0]).toMatchObject({ start: 0, end: 28 });
    expect(chunks.at(-1)!.end).toBeCloseTo(dur(f));
  });

  it('prefers the latest pause before the 28 s limit', () => {
    const f = [...secs(10, talk), ...secs(0.96, pause), ...secs(9.6, talk), ...secs(0.96, pause), ...secs(20, talk)];
    const [first] = planChunks(f, [], BASE, dur(f));
    // Second pause spans 20.64-21.6 s of frames; the cut is at the middle of the pause run.
    expect(first!.end).toBeGreaterThan(20);
    expect(first!.end).toBeLessThan(22.5);
  });

  it('ignores pauses shorter than 0.4 s (no run) and pauses in the first second', () => {
    const f = [...secs(0.48, pause), ...secs(40, talk)];
    expect(planChunks(f, [], BASE, dur(f))[0]!.end).toBe(28);
  });

  it('cuts at every laugh start, even when under 28 s', () => {
    const f = [...secs(8, talk), ...secs(2, laughF), ...secs(8, talk)];
    const chunks = planChunks(f, [{ start: 8, end: 10 }], BASE, dur(f));
    expect(chunks.map((c) => c.start)).toEqual([0, 8]);
  });

  it('rejected laughs do not cut', () => {
    const f = secs(18, talk);
    expect(planChunks(f, [{ start: 8, end: 10, confirmed: false }], BASE, dur(f))).toHaveLength(1);
  });

  it('skips chunks that are more than 70% laughter or silence', () => {
    const f = [...secs(8, talk), ...secs(6, laughF), ...secs(1, talk), ...secs(10, talk)];
    const laughs = [{ start: 8, end: 14 }, { start: 15.5, end: 16 }];
    const chunks = planChunks(f, laughs, BASE, dur(f));
    expect(chunks[0]).toMatchObject({ start: 0, end: 8, skip: false });
    expect(chunks[1]).toMatchObject({ start: 8, skip: true }); // 6 s laugh + 1.5 s talk
    expect(chunks[2]!.skip).toBe(false);
  });

  it('uncertain laughs cut but do not cause skipping until confirmed', () => {
    const f = [...secs(8, talk), ...secs(10, talk)];
    const unsure = [{ start: 8, end: 18, uncertain: true, confirmed: null }];
    const chunks = planChunks(f, unsure, BASE, dur(f));
    expect(chunks.map((c) => c.start)).toEqual([0, 8]);
    expect(chunks[1]!.skip).toBe(false);
    expect(planChunks(f, [{ ...unsure[0]!, confirmed: true }], BASE, dur(f))[1]!.skip).toBe(true);
  });

  it('skips a silent stretch', () => {
    const f = [...secs(10, talk), ...secs(20, pause)];
    const chunks = planChunks(f, [], BASE, dur(f));
    expect(chunks.at(-1)!.skip).toBe(true);
  });

  it('covers the whole set without gaps', () => {
    const f = [...secs(30, talk), ...secs(3, laughF), ...secs(50, talk), ...secs(1, pause), ...secs(5, talk)];
    const chunks = planChunks(f, [{ start: 30, end: 33 }], BASE, dur(f));
    expect(chunks[0]!.start).toBe(0);
    chunks.slice(1).forEach((c, i) => expect(c.start).toBe(chunks[i]!.end));
    expect(chunks.at(-1)!.end).toBeCloseTo(dur(f));
  });
});
