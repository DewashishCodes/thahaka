import { SEGMENTER } from './config';
import { untitledJoke } from './strings';
import type { Laugh, Segment } from './types';

/** A joke before scoring: what the heuristic (or the LLM) decides. Times in seconds. */
export interface DraftJoke {
  index: number;
  title: string;
  start: number;
  end: number;
  setupText: string;
  punchlineText: string;
  /** Index into the set's segments sorted by start, or -1 when there is no transcript. */
  punchlineSegmentIndex: number;
  laughIds: string[];
  isCrowdWork: boolean;
}

type LaughLike = Pick<Laugh, 'id' | 'start' | 'end' | 'confirmed'>;
type SegmentLike = Pick<Segment, 'start' | 'end' | 'text' | 'textRoman' | 'status'>;

/** Display text of a segment: Roman when we have it. Empty for skipped/untranscribed. */
export const segText = (s: SegmentLike) => (s.status === 'ok' ? (s.textRoman ?? s.text).trim() : '');

/** Lowercase, no punctuation, single spaces: used to match the same joke across nights (PRD Step 9). */
export function normaliseTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const firstWords = (text: string, n: number) => text.split(/\s+/).filter(Boolean).slice(0, n).join(' ').replace(/[,.;:!?…]+$/, '');

/**
 * PRD §7.3 heuristic, no key needed:
 * - every kept laugh (not rejected) ends a joke; laughs < 4 s apart with no speech between merge (tag laugh)
 * - punchline = last transcript segment ending within 2 s before the laugh; setup = everything since the previous joke
 * - title = first 4 words of the punchline, else "Joke n (m:ss)"
 */
export function segmentJokes(laughs: LaughLike[], segments: SegmentLike[]): DraftJoke[] {
  const segs = [...segments].sort((a, b) => a.start - b.start);
  const kept = laughs.filter((l) => l.confirmed !== false).sort((a, b) => a.start - b.start);
  const speechBetween = (a: number, b: number) => segs.some((s) => segText(s) && s.start < b && s.end > a);

  // Group laughs: a tag laugh joins the previous group.
  const groups: LaughLike[][] = [];
  for (const l of kept) {
    const g = groups[groups.length - 1];
    const prev = g?.[g.length - 1];
    if (g && prev && l.start - prev.end < SEGMENTER.tagLaughGapSec && !speechBetween(prev.end, l.start)) g.push(l);
    else groups.push([l]);
  }

  let jokeStart = 0;
  return groups.map((g, i) => {
    const laughStart = g[0]!.start;
    const end = Math.max(...g.map((l) => l.end));
    let punchIdx = -1;
    segs.forEach((s, j) => {
      if (segText(s) && s.end <= laughStart + 0.25 && s.end >= laughStart - SEGMENTER.punchlineWindowSec) punchIdx = j;
    });
    const punchline = punchIdx >= 0 ? segText(segs[punchIdx]!) : '';
    const setupText = segs
      .filter((s, j) => j !== punchIdx && s.start >= jokeStart - 0.25 && s.end <= laughStart + 0.25)
      .map(segText)
      .filter(Boolean)
      .join(' ');
    const n = i + 1;
    const draft: DraftJoke = {
      index: n,
      title: punchline ? firstWords(punchline, SEGMENTER.titleWords) : untitledJoke(n, laughStart),
      start: jokeStart,
      end,
      setupText,
      punchlineText: punchline,
      punchlineSegmentIndex: punchIdx,
      laughIds: g.map((l) => l.id),
      isCrowdWork: false,
    };
    jokeStart = end;
    return draft;
  });
}
