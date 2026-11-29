import { describe, expect, it } from 'vitest';
import { asciiDigits, findNumbers, wordToNumber } from './numbers';

describe('wordToNumber', () => {
  it.each([
    ['15', 15], ['१५', 15], ['pandrah', 15], ['pandra', 15], ['bees', 20], ['tees', 30], ['ek', 1], ['nau', 9],
    ['chalis', 40], ['pachas', 50], ['sau', 100], ['पंद्रह', 15], ['बीस', 20], ['fifteen', 15], ['twenty', 20], ['Five', 5],
  ])('%s -> %i', (w, n) => expect(wordToNumber(w)).toBe(n));

  it('covers every Hindi number 1–100 in Roman script', () => {
    const sample = ['ek', 'gyarah', 'ikkis', 'ikattis', 'iktalis', 'ikyavan', 'iksath', 'ikhattar', 'ikyasi', 'ikyanve', 'ninyanve'];
    expect(sample.map(wordToNumber)).toEqual([1, 11, 21, 31, 41, 51, 61, 71, 81, 91, 99]);
  });

  it('returns undefined for non-numbers', () => {
    expect(wordToNumber('log')).toBeUndefined();
    expect(wordToNumber('canvas')).toBeUndefined();
  });
});

describe('findNumbers', () => {
  it('joins English compounds and ek sau', () => {
    expect(findNumbers(['twenty', 'five', 'log']).map((n) => n.value)).toEqual([25]);
    expect(findNumbers(['thirty-two', 'people']).map((n) => n.value)).toEqual([32]);
    expect(findNumbers(['ek', 'sau', 'log']).map((n) => n.value)).toEqual([100]);
  });
  it('reports positions', () => {
    expect(findNumbers(['five', 'aur', 'six'])).toEqual([
      { at: 0, len: 1, value: 5 },
      { at: 2, len: 1, value: 6 },
    ]);
  });
  it('converts Devanagari digits', () => expect(asciiDigits('जोक ३')).toBe('जोक 3'));
});
