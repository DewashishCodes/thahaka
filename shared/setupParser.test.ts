import { describe, expect, it } from 'vitest';
import { isEmptySetup, mergeSetup, parseSetup, shortVenue } from './setupParser';
import { setLocale, setupConfirm } from './strings';

describe('parseSetup', () => {
  it('parses the PRD example with punctuation', () => {
    expect(parseSetup('Canvas Laugh Club, Bandra, around pandrah log, Hinglish set.')).toEqual({
      venue: 'Canvas Laugh Club',
      area: 'Bandra',
      crowdSize: 15,
      languages: ['Hinglish'],
    });
  });

  it('parses the PRD example without punctuation (how Web Speech returns it)', () => {
    expect(parseSetup('canvas laugh club bandra around pandrah log hinglish set')).toEqual({
      venue: 'Canvas Laugh Club',
      area: 'Bandra',
      crowdSize: 15,
      languages: ['Hinglish'],
    });
  });

  it('reads digits, English and Devanagari crowd sizes', () => {
    expect(parseSetup('Habitat, 40 people, English').crowdSize).toBe(40);
    expect(parseSetup('crowd twenty five hai').crowdSize).toBe(25);
    expect(parseSetup('कैनवास बांद्रा पंद्रह लोग हिंग्लिश').crowdSize).toBe(15);
    expect(parseSetup('tees log the').crowdSize).toBe(30);
  });

  it('handles a crowd-only correction', () => {
    expect(parseSetup('crowd bees hai')).toEqual({ crowdSize: 20 });
  });

  it('handles explicit venue and area corrections', () => {
    expect(parseSetup('venue Tuning Fork hai')).toEqual({ venue: 'Tuning Fork' });
    expect(parseSetup('area Koramangala')).toEqual({ area: 'Koramangala' });
  });

  it('collects several languages', () => {
    expect(parseSetup('Hindi aur English mix').languages).toEqual(['Hindi', 'English']);
  });

  it('uses the second comma part as the area when it is not a known place', () => {
    expect(parseSetup('Bonobo, Kalyani Nagar, 12 log')).toMatchObject({ venue: 'Bonobo', area: 'Kalyani Nagar', crowdSize: 12 });
  });

  it('ignores numbers that are not crowd sizes, and out-of-range crowds', () => {
    expect(parseSetup('Studio 9 Andheri').crowdSize).toBeUndefined();
    expect(parseSetup('500 log').crowdSize).toBeUndefined();
  });

  it('returns nothing for nothing', () => {
    expect(isEmptySetup(parseSetup(''))).toBe(true);
    expect(isEmptySetup(parseSetup('um hai'))).toBe(true);
    expect(isEmptySetup(parseSetup('kuch nahi pata'))).toBe(true);
  });
});

describe('confirmation', () => {
  it('speaks the PRD line in Hinglish', () => {
    setLocale('hinglish');
    const s = parseSetup('Canvas Laugh Club, Bandra, around pandrah log, Hinglish set.');
    expect(setupConfirm(shortVenue(s.venue!), s.crowdSize, s.languages)).toBe('Canvas, 15 log, Hinglish. Phone ko stage ki taraf rakho.');
    setLocale('en');
  });
  it('merges corrections', () => {
    const first = parseSetup('Canvas, Bandra, 15 log, Hinglish');
    expect(mergeSetup(first, parseSetup('crowd bees hai'))).toMatchObject({ venue: 'Canvas', crowdSize: 20, area: 'Bandra' });
  });
});
