import { describe, expect, it } from 'vitest';
import { normaliseTitle, segmentJokes } from './segmenter';
import type { Segment } from './types';

const laugh = (id: string, start: number, end: number, confirmed: boolean | null = null) => ({ id, start, end, confirmed });
const seg = (start: number, end: number, text: string, extra: Partial<Segment> = {}) =>
  ({ start, end, text, status: 'ok', ...extra }) as Pick<Segment, 'start' | 'end' | 'text' | 'textRoman' | 'status'>;

describe('segmentJokes', () => {
  const segments = [
    seg(0, 12, 'Main Pune se hoon, engineer bhi hoon.'),
    seg(12, 20, 'Matlab ghar walon ke liye already successful.'),
    seg(22, 40, 'Bangalore mein traffic itna hai'),
    seg(40, 50, 'ki maine nayi language seekh li.'),
  ];

  it('each laugh ends a joke, with punchline, setup and a 4-word title', () => {
    const jokes = segmentJokes([laugh('a', 20, 22), laugh('b', 50, 51.5)], segments);
    expect(jokes).toHaveLength(2);
    expect(jokes[0]).toMatchObject({
      index: 1,
      start: 0,
      end: 22,
      title: 'Matlab ghar walon ke',
      punchlineText: 'Matlab ghar walon ke liye already successful.',
      setupText: 'Main Pune se hoon, engineer bhi hoon.',
      punchlineSegmentIndex: 1,
      laughIds: ['a'],
    });
    expect(jokes[1]).toMatchObject({ start: 22, end: 51.5, title: 'ki maine nayi language', setupText: 'Bangalore mein traffic itna hai' });
  });

  it('merges a tag laugh (< 4 s later, no speech between) into the same joke', () => {
    const jokes = segmentJokes([laugh('a', 20, 22), laugh('b', 24, 25)], segments.slice(0, 2));
    expect(jokes).toHaveLength(1);
    expect(jokes[0]!.laughIds).toEqual(['a', 'b']);
    expect(jokes[0]!.end).toBe(25);
  });

  it('does not merge when someone speaks between the laughs', () => {
    const jokes = segmentJokes([laugh('a', 20, 21), laugh('b', 23, 24)], [...segments.slice(0, 2), seg(21, 23, 'Aur haan')]);
    expect(jokes).toHaveLength(2);
  });

  it('does not merge laughs 4 s or more apart', () => {
    expect(segmentJokes([laugh('a', 20, 21), laugh('b', 25, 26)], [])).toHaveLength(2);
  });

  it('uses "Joke n (m:ss)" titles with no transcript', () => {
    const jokes = segmentJokes([laugh('a', 75, 77)], []);
    expect(jokes[0]).toMatchObject({ title: 'Joke 1 (1:15)', punchlineText: '', setupText: '', punchlineSegmentIndex: -1 });
  });

  it('ignores rejected laughs but keeps uncertain ones', () => {
    const jokes = segmentJokes([laugh('a', 20, 22, false), laugh('b', 50, 51)], segments);
    expect(jokes).toHaveLength(1);
    expect(jokes[0]!.laughIds).toEqual(['b']);
    expect(jokes[0]!.start).toBe(0); // the rejected laugh doesn't end a joke
  });

  it('prefers Roman text and skips untranscribed segments for the punchline', () => {
    const jokes = segmentJokes(
      [laugh('a', 20, 22)],
      [seg(0, 10, 'नमस्ते', { textRoman: 'namaste doston kaise ho' }), seg(10, 20, '', { status: 'untranscribed' })],
    );
    expect(jokes[0]!.title).toBe('Joke 1 (0:20)'); // last segment before the laugh is untranscribed and 10 s earlier is too far
    expect(jokes[0]!.setupText).toBe('namaste doston kaise ho');
  });

  it('no laughs, no jokes', () => {
    expect(segmentJokes([], segments)).toEqual([]);
  });
});

describe('normaliseTitle', () => {
  it('lowercases and strips punctuation', () => {
    expect(normaliseTitle('  Bangalore Traffic!!  ')).toBe('bangalore traffic');
    expect(normaliseTitle('Mummy, ko-lagta hai…')).toBe('mummy ko lagta hai');
  });
});
