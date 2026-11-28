import { describe, expect, it } from 'vitest';
import { estimateSttInr } from './costs';

const plans = [
  { start: 0, end: 30, skip: false },
  { start: 30, end: 34, skip: false }, // 4 s: Groq bills 10 s
  { start: 34, end: 60, skip: true }, // not sent
];

describe('estimateSttInr', () => {
  it('per-minute providers bill only what was sent', () => {
    expect(estimateSttInr('bodhan', plans)).toBeCloseTo((34 / 60) * 0.1);
    expect(estimateSttInr('sarvam', plans)).toBeCloseTo((34 / 60) * 0.49);
  });
  it('groq applies the 10 s minimum per request', () => {
    expect(estimateSttInr('groq', plans)).toBeCloseTo((40 / 3600) * 0.111 * 84);
  });
  it('nothing sent costs nothing', () => {
    expect(estimateSttInr('groq', [{ start: 0, end: 10, skip: true }])).toBe(0);
  });
});
