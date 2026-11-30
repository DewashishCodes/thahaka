import { afterEach, describe, expect, it } from 'vitest';
import { chip, debrief, mmss, setLocale, setupConfirm, stringsFor, type Strings } from './strings';

afterEach(() => setLocale('en'));
const base = { jokes: 8, lpm: 3.25, bestTitle: 'Bangalore traffic', bestDur: 4.4 };

describe('strings', () => {
  it('formats m:ss', () => {
    expect(mmss(0)).toBe('0:00');
    expect(mmss(75)).toBe('1:15');
    expect(mmss(-3)).toBe('0:00');
  });

  it('defaults to English', () => {
    expect(setupConfirm('Canvas', 15, ['Hinglish'])).toBe('Canvas, 15 people, Hinglish. Point the phone at the stage.');
    expect(debrief({ ...base, deadZone: { start: 130, duration: 52 } })).toBe(
      '8 jokes, 3.3 laughs per minute. Biggest laugh: Bangalore traffic, 4 seconds. Dead zone at 2:10, 52 seconds without a laugh.',
    );
    expect(debrief({ ...base, bestTitle: null, deadZone: null })).toBe('8 jokes, 3.3 laughs per minute. No dead zones. Nice.');
  });

  it('keeps the PRD Hinglish strings exactly', () => {
    setLocale('hinglish');
    expect(setupConfirm('Canvas', 15, ['Hinglish'])).toBe('Canvas, 15 log, Hinglish. Phone ko stage ki taraf rakho.');
    expect(setupConfirm()).toBe('Phone ko stage ki taraf rakho.');
    expect(debrief({ ...base, deadZone: { start: 130, duration: 52 } })).toBe(
      '8 jokes, 3.3 laughs per minute. Sabse bada laugh: Bangalore traffic, 4 seconds. Dead zone 2:10 pe, 52 seconds bina laugh.',
    );
    expect(debrief({ ...base, deadZone: null })).toMatch(/Koi dead zone nahi, badhiya\.$/);
  });

  it('speaks Hindi in Devanagari', () => {
    setLocale('hi');
    expect(debrief({ ...base, deadZone: null })).toBe('8 जोक्स, 3.3 हँसी प्रति मिनट। सबसे बड़ी हँसी: Bangalore traffic, 4 सेकंड। कोई डेड ज़ोन नहीं, बढ़िया।');
  });

  it('has every key in every language', () => {
    const keys = (s: Strings) => Object.keys(s).sort();
    expect(keys(stringsFor('hi'))).toEqual(keys(stringsFor('en')));
    expect(keys(stringsFor('hinglish'))).toEqual(keys(stringsFor('en')));
  });

  it('renders provider chips', () => {
    expect(chip('Transcription', 'Bodhan')).toBe('Transcription: Bodhan ✓');
    expect(chip('Transcription', null)).toBe('Transcription: key not set');
  });
});
