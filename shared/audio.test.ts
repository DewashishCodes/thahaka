import { describe, expect, it } from 'vitest';
import { baselineDb, countClipped, isNoisyRoom, LevelTracker, median, rmsDb, type LevelStatus, LiveLaughCounter } from './audio';
import { RECORDER } from './config';

/** Feeds 100 ms frames from fromT to toT (inclusive) at a constant level; returns the last status. */
function feed(tracker: LevelTracker, fromT: number, toT: number, db: number, clipped = 0, total = 1000): LevelStatus {
  let last: LevelStatus | undefined;
  for (let i = 0; fromT + i * 0.1 <= toT + 1e-9; i++) last = tracker.push({ t: fromT + i * 0.1, db, clipped, total });
  return last!;
}

describe('rmsDb', () => {
  it('is 0 dBFS for a full-scale square wave', () => {
    expect(rmsDb([1, -1, 1, -1])).toBeCloseTo(0);
  });
  it('is about -6 dBFS at half amplitude', () => {
    expect(rmsDb([0.5, -0.5])).toBeCloseTo(-6.02, 1);
  });
  it('floors silence and empty input', () => {
    expect(rmsDb([0, 0, 0])).toBe(RECORDER.silenceFloorDb);
    expect(rmsDb([])).toBe(RECORDER.silenceFloorDb);
  });
});

describe('clipping and baseline helpers', () => {
  it('counts samples above 0.99 only', () => {
    expect(countClipped([0.99, 1, -1, 0.5, -0.995])).toBe(3);
  });
  it('baseline is the median, robust to a spike', () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([4, 1, 2, 3])).toBe(2.5);
    expect(baselineDb([-50, -50, -10, -50, -49])).toBe(-50);
  });
  it('noisy room at or above -40 dBFS', () => {
    expect(isNoisyRoom(-45)).toBe(false);
    expect(isNoisyRoom(-40)).toBe(true);
  });
});

describe('LevelTracker', () => {
  it('auto-stops after 90 s without speech-level audio, not before', () => {
    const tr = new LevelTracker(-50);
    expect(feed(tr, 0, 20, -30).autoStop).toBe(false); // speaking until t=20
    expect(feed(tr, 20.1, 109.8, -48).autoStop).toBe(false); // 89.8 s since last speech
    expect(feed(tr, 110, 110.2, -48).autoStop).toBe(true);
  });

  it('speech resets the silence timer', () => {
    const tr = new LevelTracker(-50);
    feed(tr, 0, 80, -50);
    feed(tr, 80.1, 81, -40); // speech
    expect(feed(tr, 81.1, 160, -50).autoStop).toBe(false);
  });

  it('flags clipping above 1% of samples over 5 s', () => {
    const tr = new LevelTracker(-50);
    expect(feed(tr, 0, 5, -20, 5, 1000).clipping).toBe(false); // 0.5%
    expect(feed(tr, 5.1, 10, -5, 50, 1000).clipping).toBe(true); // 5%
    expect(feed(tr, 10.1, 16, -20, 0, 1000).clipping).toBe(false); // window has moved on
  });

  it('shows "too far" in the first 30 s only when nothing reaches baseline + 6 dB', () => {
    const tr = new LevelTracker(-50);
    expect(feed(tr, 0, 4, -48).tooFar).toBe(false); // grace period
    expect(feed(tr, 4.1, 10, -48).tooFar).toBe(true);
    expect(feed(tr, 10.1, 12, -35).tooFar).toBe(false); // talking close
    const late = new LevelTracker(-50);
    expect(feed(late, 0, 40, -48).tooFar).toBe(false); // past 30 s
  });

  it('uses the first 10 s as baseline when the room check was skipped', () => {
    const tr = new LevelTracker(null);
    feed(tr, 0, 9.9, -42);
    expect(tr.finalBaseline).toBeNull();
    const s = feed(tr, 10, 10.1, -20);
    expect(tr.finalBaseline).toBe(-42);
    expect(s.baseline).toBe(-42);
  });

  it('meter rises with level above baseline and stays within 0..1', () => {
    const tr = new LevelTracker(-50);
    expect(feed(tr, 0, 2, -50).meter).toBeCloseTo(0);
    const loud = feed(tr, 2.1, 5, 0).meter;
    expect(loud).toBeGreaterThan(0.95);
    expect(loud).toBeLessThanOrEqual(1);
  });
});

describe('LiveLaughCounter', () => {
  const run = (c: LiveLaughCounter, from: number, to: number, meter: number) => {
    let hits = 0;
    for (let t = from; t < to; t += 0.1) if (c.push(Math.round(t * 10) / 10, meter)) hits++;
    return hits;
  };
  it('counts a sustained loud stretch once', () => {
    const c = new LiveLaughCounter();
    expect(run(c, 0, 3, 0.9)).toBe(1);
    expect(c.count).toBe(1);
  });
  it('ignores blips shorter than the minimum', () => {
    const c = new LiveLaughCounter();
    run(c, 0, 0.3, 0.9);
    run(c, 0.3, 2, 0.1);
    expect(c.count).toBe(0);
  });
  it('needs a quiet gap between moments', () => {
    const c = new LiveLaughCounter();
    run(c, 0, 1, 0.9);
    run(c, 1, 1.4, 0.1); // too short a gap
    run(c, 1.4, 2.4, 0.9);
    expect(c.count).toBe(1);
    run(c, 2.4, 4, 0.1);
    run(c, 4, 5, 0.9);
    expect(c.count).toBe(2);
  });
});
