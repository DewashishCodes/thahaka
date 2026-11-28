import { describe, expect, it } from 'vitest';
import { chip, debrief, mmss, setupConfirm } from './strings';

describe('strings', () => {
  it('formats m:ss', () => {
    expect(mmss(0)).toBe('0:00');
    expect(mmss(75)).toBe('1:15');
    expect(mmss(-3)).toBe('0:00');
  });

  it('renders the PRD setup confirmation exactly', () => {
    expect(setupConfirm('Canvas', 15, ['Hinglish'])).toBe('Canvas, 15 log, Hinglish. Phone ko stage ki taraf rakho.');
    expect(setupConfirm()).toBe('Phone ko stage ki taraf rakho.');
  });

  it('renders the debrief with and without a dead zone', () => {
    const base = { jokes: 8, lpm: 3.25, bestTitle: 'Bangalore traffic', bestDur: 4.4 };
    expect(debrief({ ...base, deadZone: { start: 130, duration: 52 } })).toBe(
      '8 jokes, 3.3 laughs per minute. Sabse bada laugh: Bangalore traffic, 4 seconds. Dead zone 2:10 pe, 52 seconds bina laugh.',
    );
    expect(debrief({ ...base, deadZone: null })).toMatch(/Koi dead zone nahi, badhiya\.$/);
  });

  it('renders provider chips', () => {
    expect(chip('Transcription', 'Bodhan')).toBe('Transcription: Bodhan ✓');
    expect(chip('Transcription', null)).toBe('Transcription: key not set');
  });
});
