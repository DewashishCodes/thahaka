import { describe, expect, it } from 'vitest';
import { debriefFor, splitSentences } from './debrief';

const zone = (start: number, duration: number) => ({ start, end: start + duration, duration, setupText: '' });

describe('debriefFor', () => {
  it('fills the PRD template with the longest dead zone', () => {
    const text = debriefFor({
      jokeCount: 5,
      laughsPerMinute: 2.4,
      best: { index: 3, title: 'Mummy ko lagta hai', laughSec: 5.3, score: 9 },
      deadZones: [zone(30, 50), zone(125, 62)],
    });
    expect(text).toBe('5 jokes, 2.4 laughs per minute. Biggest laugh: Mummy ko lagta hai, 5 seconds. Dead zone at 2:05, 62 seconds without a laugh.');
  });

  it('says no dead zone', () => {
    expect(debriefFor({ jokeCount: 1, laughsPerMinute: 1, best: { index: 1, title: 'Auto wala', laughSec: 2, score: 2 }, deadZones: [] })).toMatch(
      /No dead zones\. Nice\.$/,
    );
  });

  it('leaves out the best laugh when there were no laughs', () => {
    expect(debriefFor({ jokeCount: 0, laughsPerMinute: 0, best: null, deadZones: [zone(0, 90)] })).toBe(
      '0 jokes, 0.0 laughs per minute. Dead zone at 0:00, 90 seconds without a laugh.',
    );
  });
});

describe('splitSentences', () => {
  it('splits on sentence ends but not decimals or times', () => {
    expect(splitSentences('5 jokes, 2.4 laughs per minute. Sabse bada laugh: X, 5 seconds. Dead zone 2:05 pe.')).toEqual([
      '5 jokes, 2.4 laughs per minute.',
      'Sabse bada laugh: X, 5 seconds.',
      'Dead zone 2:05 pe.',
    ]);
  });
  it('splits on the Devanagari danda', () => expect(splitSentences('पहला। दूसरा')).toEqual(['पहला।', 'दूसरा']));
});
