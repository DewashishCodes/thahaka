import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { LAUGHS } from './config';
import {
  buildLaughEvents,
  classIndices,
  classifyFrame,
  DEFAULT_LAUGH_PARAMS as P,
  parseClassMap,
  precisionRecall,
  strengthOf,
  type FrameScores,
} from './laughs';

const BASE = -50;
const quiet: FrameScores = { laugh: 0.01, applause: 0.01, speech: 0.1, db: -50 };
const speech: FrameScores = { laugh: 0.05, applause: 0.01, speech: 0.9, db: -30 };
const laugh: FrameScores = { laugh: 0.85, applause: 0.05, speech: 0.2, db: -35 };
const unsure: FrameScores = { laugh: 0.5, applause: 0.05, speech: 0.3, db: -38 };
const clap: FrameScores = { laugh: 0.2, applause: 0.8, speech: 0.05, db: -30 };

/** Builds a frame array from a pattern like "..LLL..": . quiet, s speech, L laugh, u uncertain, A applause. */
function frames(pattern: string): FrameScores[] {
  const map: Record<string, FrameScores> = { '.': quiet, s: speech, L: laugh, u: unsure, A: clap };
  return [...pattern].map((c) => map[c]!);
}

describe('classifyFrame', () => {
  it('needs both the score and the dB gate', () => {
    expect(classifyFrame(laugh, BASE)).toBe('laugh');
    expect(classifyFrame({ ...laugh, db: BASE + 5.9 }, BASE)).toBeNull(); // bar noise: right sound, too quiet
    expect(classifyFrame({ ...laugh, db: BASE + 6 }, BASE)).toBe('laugh');
  });

  it('marks 0.4-0.6 as uncertain', () => {
    expect(classifyFrame(unsure, BASE)).toBe('uncertain');
    expect(classifyFrame({ ...unsure, laugh: 0.39 }, BASE)).toBeNull();
    expect(classifyFrame({ ...unsure, laugh: 0.6 }, BASE)).toBe('laugh');
  });

  it('counts applause and cheering', () => {
    expect(classifyFrame(clap, BASE)).toBe('applause');
    expect(classifyFrame({ ...clap, applause: 0.49 }, BASE)).toBeNull();
  });

  it('ignores loud speech', () => {
    expect(classifyFrame(speech, BASE)).toBeNull();
  });

  it('energy detector flags loud frames as uncertain regardless of class', () => {
    const p = { ...P, detector: 'energy' as const };
    expect(classifyFrame(speech, BASE, p)).toBe('uncertain'); // -30 >= -50 + 12
    expect(classifyFrame({ ...laugh, db: -40 }, BASE, p)).toBeNull();
  });
});

describe('buildLaughEvents', () => {
  const hop = LAUGHS.hopSec;

  it('returns nothing for a set with no laughs', () => {
    expect(buildLaughEvents(frames('ss..sss..ss'), BASE)).toEqual([]);
  });

  it('turns consecutive laugh frames into one event spanning the frames', () => {
    const [e, ...rest] = buildLaughEvents(frames('ss.LLL.ss'), BASE);
    expect(rest).toHaveLength(0);
    expect(e!.start).toBeCloseTo(3 * hop);
    expect(e!.end).toBeCloseTo(5 * hop + LAUGHS.frameSec);
    expect(e!.kind).toBe('laugh');
    expect(e!.uncertain).toBe(false);
    expect(e!.peakDbAboveRoom).toBe(15);
    expect(e!.meanScore).toBeCloseTo(0.85);
  });

  it('merges across short gaps (< 0.5 s between frame spans), splits on long ones', () => {
    // L at 0 and 3: frame 0 ends 0.96, frame 3 starts 1.44 -> gap 0.48 -> merge.
    expect(buildLaughEvents(frames('L..L'), BASE)).toHaveLength(1);
    // L at 0 and 4: gap 0.96 -> two events.
    expect(buildLaughEvents(frames('L...L'), BASE)).toHaveLength(2);
  });

  it('respects a custom merge gap', () => {
    expect(buildLaughEvents(frames('L...L'), BASE, { ...P, mergeGapSec: 1 })).toHaveLength(1);
  });

  it('drops events shorter than minEventSec', () => {
    expect(buildLaughEvents(frames('.L.'), BASE)).toHaveLength(1); // one frame = 0.96 s
    expect(buildLaughEvents(frames('.L.'), BASE, { ...P, minEventSec: 1 })).toHaveLength(0);
  });

  it('an event is uncertain only when more than half its frames are', () => {
    expect(buildLaughEvents(frames('uuL'), BASE)[0]!.uncertain).toBe(true);
    expect(buildLaughEvents(frames('uLL'), BASE)[0]!.uncertain).toBe(false);
    expect(buildLaughEvents(frames('uL'), BASE)[0]!.uncertain).toBe(false); // exactly half
  });

  it('applause events', () => {
    const [e] = buildLaughEvents(frames('sAAAL'), BASE);
    expect(e!.kind).toBe('applause');
    expect(e!.meanScore).toBeCloseTo((0.8 * 3 + 0.85) / 4);
    expect(buildLaughEvents(frames('LLLA'), BASE)[0]!.kind).toBe('laugh');
  });

  it('energy detector events are always uncertain', () => {
    const evs = buildLaughEvents(frames('..ss..'), BASE, { ...P, detector: 'energy' });
    expect(evs).toHaveLength(1);
    expect(evs[0]!.uncertain).toBe(true);
  });
});

describe('strengthOf', () => {
  it('Chuckle < 1 s, Laugh 1-3 s, Big > 3 s or applause', () => {
    expect(strengthOf({ start: 0, end: 0.96, kind: 'laugh' })).toBe('Chuckle');
    expect(strengthOf({ start: 0, end: 1, kind: 'laugh' })).toBe('Laugh');
    expect(strengthOf({ start: 0, end: 3, kind: 'laugh' })).toBe('Laugh');
    expect(strengthOf({ start: 0, end: 3.01, kind: 'laugh' })).toBe('Big');
    expect(strengthOf({ start: 0, end: 0.96, kind: 'applause' })).toBe('Big');
  });
});

describe('precisionRecall', () => {
  it('scores detections against hand labels by overlap', () => {
    const labels = [
      { start: 10, end: 12 },
      { start: 30, end: 31 },
      { start: 50, end: 55 },
    ];
    const detected = [
      { start: 11, end: 13 }, // hit
      { start: 52, end: 53 }, // hit
      { start: 70, end: 71 }, // false laugh
    ];
    expect(precisionRecall(detected, labels)).toEqual({ precision: 2 / 3, recall: 2 / 3, falsePositives: 1, missed: 1 });
  });

  it('is null when there is nothing to score', () => {
    expect(precisionRecall([], [])).toEqual({ precision: null, recall: null, falsePositives: 0, missed: 0 });
  });
});

describe('class map', () => {
  const csv = fs.readFileSync(path.join(__dirname, '../client/public/models/yamnet/yamnet_class_map.csv'), 'utf8');
  const names = parseClassMap(csv);

  it('parses all 521 classes including quoted names', () => {
    expect(names).toHaveLength(521);
    expect(names[0]).toBe('Speech');
    expect(names).toContain('Chuckle, chortle');
  });

  it('resolves every PRD class by display name', () => {
    const idx = classIndices(names, [...LAUGHS.laughClasses, ...LAUGHS.applauseClasses, LAUGHS.speechClass]);
    expect(idx.every((i) => i >= 0)).toBe(true);
    expect(names[idx[0]!]).toBe('Laughter');
  });

  it('throws on an unknown class', () => {
    expect(() => classIndices(names, ['Kazoo solo'])).toThrow(/Kazoo solo/);
  });
});
