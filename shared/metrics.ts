import { METRICS } from './config';
import { strengthOf } from './laughs';
import { segText } from './segmenter';
import type { Laugh, Segment, Strength } from './types';
import { median } from './audio';

type LaughLike = Pick<Laugh, 'id' | 'start' | 'end' | 'peakDbAboveRoom' | 'kind' | 'uncertain' | 'confirmed'>;
type SegmentLike = Pick<Segment, 'start' | 'end' | 'text' | 'textRoman' | 'status'>;
interface JokeLike {
  index: number;
  title: string;
  laughIds: string[];
  isCrowdWork: boolean;
}

/** PRD §7.4: duration × (1 + clamp(peak dB above room, 0, 20) / 10). Rejected laughs score 0. */
export function laughScore(l: LaughLike): number {
  if (l.confirmed === false) return 0;
  const peak = Math.min(Math.max(l.peakDbAboveRoom, 0), METRICS.peakDbClamp);
  return (l.end - l.start) * (1 + peak / METRICS.peakDbDivisor);
}

/** Counts toward laughs per minute: certain and not rejected, or confirmed by the user. */
export const countsAsLaugh = (l: LaughLike) => l.confirmed === true || (l.confirmed === null && !l.uncertain);

const STRENGTH_RANK: Record<Strength, number> = { Chuckle: 0, Laugh: 1, Big: 2 };

export interface JokeScore {
  score: number;
  /** null when the night's median is 0 ("n/a"). */
  roomRelative: number | null;
  strength: Strength;
  /** Total laugh seconds (rejected laughs excluded). */
  laughSec: number;
}

/**
 * Scores every joke: jokeScore = Σ laughScore; roomRelative = score / median(score of non-crowd-work jokes);
 * strength = the joke's strongest laugh.
 */
export function scoreJokes(jokes: JokeLike[], laughs: LaughLike[]): JokeScore[] {
  const byId = new Map(laughs.map((l) => [l.id, l]));
  const raw = jokes.map((j) => {
    const ls = j.laughIds.map((id) => byId.get(id)).filter((l): l is LaughLike => !!l && l.confirmed !== false);
    const strength = ls.reduce<Strength>((best, l) => (STRENGTH_RANK[strengthOf(l)] > STRENGTH_RANK[best] ? strengthOf(l) : best), 'Chuckle');
    return {
      score: round(ls.reduce((a, l) => a + laughScore(l), 0)),
      strength,
      laughSec: round(ls.reduce((a, l) => a + (l.end - l.start), 0)),
    };
  });
  const med = median(raw.filter((_, i) => !jokes[i]!.isCrowdWork).map((r) => r.score));
  return raw.map((r) => ({ ...r, roomRelative: med > 0 ? round(r.score / med) : null }));
}

export function laughsPerMinute(laughs: LaughLike[], durationSec: number): number {
  if (durationSec <= 0) return 0;
  return laughs.filter(countsAsLaugh).length / (durationSec / 60);
}

export interface DeadZone {
  start: number;
  end: number;
  duration: number;
  /** What was said during the stretch (for "here's where it went quiet"). */
  setupText: string;
}

/**
 * PRD §7.4: a stretch longer than 45 s between laughs (or from the start to the first laugh) while speech is present.
 * With no laughs at all, the whole set is one stretch. Rejected laughs don't break a stretch.
 * `hasSpeech` decides "speech is present" (transcript or YAMNet speech frames); default assumes yes.
 */
export function deadZones(
  laughs: LaughLike[],
  durationSec: number,
  segments: SegmentLike[] = [],
  hasSpeech: (start: number, end: number) => boolean = () => true,
): DeadZone[] {
  const kept = laughs.filter((l) => l.confirmed !== false).sort((a, b) => a.start - b.start);
  const bounds: [number, number][] = [];
  let from = 0;
  for (const l of kept) {
    bounds.push([from, l.start]);
    from = Math.max(from, l.end);
  }
  if (kept.length === 0) bounds.push([0, durationSec]);
  return bounds
    .filter(([s, e]) => e - s > METRICS.deadZoneSec && hasSpeech(s, e))
    .map(([s, e]) => ({
      start: round(s),
      end: round(e),
      duration: round(e - s),
      setupText: segments
        .filter((seg) => seg.start < e && seg.end > s)
        .map(segText)
        .filter(Boolean)
        .join(' '),
    }));
}

/** Speech presence from the transcript, else from YAMNet speech scores (>= 20% of frames over 0.5). */
export function speechDetector(segments: SegmentLike[], frames?: { speech: number }[], hopSec = 0.48) {
  return (start: number, end: number): boolean => {
    if (segments.some((s) => segText(s) && s.start < end && s.end > start)) return true;
    if (!frames?.length) return segments.length === 0; // no information at all: assume speech
    const inRange = frames.filter((_, i) => i * hopSec >= start && i * hopSec < end);
    return inRange.length > 0 && inRange.filter((f) => f.speech >= 0.5).length / inRange.length >= 0.2;
  };
}

/** PRD §7.4: crowd under 8, or fewer than 3 laughs, means "Low confidence, small room". */
export function isLowConfidence(crowdSize: number | undefined, laughs: LaughLike[]): boolean {
  return (crowdSize !== undefined && crowdSize < METRICS.lowConfidenceCrowd) || laughs.filter(countsAsLaugh).length < METRICS.lowConfidenceMinLaughs;
}

export interface SetSummary {
  durationSec: number;
  jokeCount: number;
  laughsPerMinute: number;
  best: { index: number; title: string; laughSec: number; score: number } | null;
  deadZones: DeadZone[];
  lowConfidence: boolean;
  scores: JokeScore[];
}

/** Everything the summary bar and the spoken debrief need. */
export function summarize(args: {
  durationSec: number;
  crowdSize?: number;
  jokes: JokeLike[];
  laughs: LaughLike[];
  segments?: SegmentLike[];
  frames?: { speech: number }[];
  hopSec?: number;
}): SetSummary {
  const segments = args.segments ?? [];
  const scores = scoreJokes(args.jokes, args.laughs);
  let best: SetSummary['best'] = null;
  scores.forEach((s, i) => {
    if (s.score > 0 && (!best || s.score > best.score)) best = { index: args.jokes[i]!.index, title: args.jokes[i]!.title, laughSec: s.laughSec, score: s.score };
  });
  return {
    durationSec: args.durationSec,
    jokeCount: args.jokes.length,
    laughsPerMinute: round(laughsPerMinute(args.laughs, args.durationSec)),
    best,
    deadZones: deadZones(args.laughs, args.durationSec, segments, speechDetector(segments, args.frames, args.hopSec)),
    lowConfidence: isLowConfidence(args.crowdSize, args.laughs),
    scores,
  };
}

const round = (x: number) => Math.round(x * 100) / 100;
