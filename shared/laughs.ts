import { LAUGHS, STRENGTH } from './config';
import type { Strength } from './types';

/** Per-frame values from YAMNet (or energy only), one per hop. */
export interface FrameScores {
  /** Highest score among the laugh classes. */
  laugh: number;
  /** Highest of Applause and Cheering. */
  applause: number;
  speech: number;
  /** Frame RMS in dBFS. */
  db: number;
}

export type Detector = 'yamnet' | 'energy';
export type FrameKind = 'laugh' | 'uncertain' | 'applause' | null;

export interface LaughParams {
  detector: Detector;
  laughScoreMin: number;
  uncertainScoreMin: number;
  dbAboveRoom: number;
  applauseScoreMin: number;
  mergeGapSec: number;
  minEventSec: number;
  energyDbAbove: number;
  hopSec: number;
  frameSec: number;
}

export const DEFAULT_LAUGH_PARAMS: LaughParams = {
  detector: LAUGHS.detector,
  laughScoreMin: LAUGHS.laughScoreMin,
  uncertainScoreMin: LAUGHS.uncertainScoreMin,
  dbAboveRoom: LAUGHS.dbAboveRoom,
  applauseScoreMin: LAUGHS.applauseScoreMin,
  mergeGapSec: LAUGHS.mergeGapSec,
  minEventSec: LAUGHS.minEventSec,
  energyDbAbove: LAUGHS.energyDbAbove,
  hopSec: LAUGHS.hopSec,
  frameSec: LAUGHS.frameSec,
};

export interface LaughEvent {
  start: number;
  end: number;
  peakDbAboveRoom: number;
  meanScore: number;
  kind: 'laugh' | 'applause';
  uncertain: boolean;
}

/** PRD §7.1 frame rules. Every kind must also pass the dB gate (baseline + dbAboveRoom), which keeps bar noise out. */
export function classifyFrame(f: FrameScores, baseline: number, p: LaughParams = DEFAULT_LAUGH_PARAMS): FrameKind {
  if (p.detector === 'energy') return f.db >= baseline + p.energyDbAbove ? 'uncertain' : null;
  if (f.db < baseline + p.dbAboveRoom) return null;
  if (f.laugh >= p.laughScoreMin) return 'laugh';
  if (f.applause >= p.applauseScoreMin) return 'applause';
  if (f.laugh >= p.uncertainScoreMin) return 'uncertain';
  return null;
}

/**
 * Merges flagged frames into laugh events (PRD §7.1). Frame i spans [i*hop, i*hop + frameSec].
 * Events closer than mergeGapSec merge; events shorter than minEventSec are dropped.
 * An event is uncertain if more than half its frames are uncertain, and applause if at least half are applause.
 * Energy-only events are always uncertain, so they need voice confirmation.
 */
export function buildLaughEvents(frames: FrameScores[], baseline: number, p: LaughParams = DEFAULT_LAUGH_PARAMS): LaughEvent[] {
  type Group = { start: number; end: number; idx: number[]; kinds: FrameKind[] };
  const groups: Group[] = [];
  frames.forEach((f, i) => {
    const kind = classifyFrame(f, baseline, p);
    if (!kind) return;
    const start = i * p.hopSec;
    const end = start + p.frameSec;
    const g = groups[groups.length - 1];
    if (g && start - g.end < p.mergeGapSec) {
      g.end = end;
      g.idx.push(i);
      g.kinds.push(kind);
    } else groups.push({ start, end, idx: [i], kinds: [kind] });
  });

  return groups
    .filter((g) => g.end - g.start >= p.minEventSec)
    .map((g) => {
      const n = g.idx.length;
      const count = (k: FrameKind) => g.kinds.filter((x) => x === k).length;
      const peak = Math.max(...g.idx.map((i) => frames[i]!.db));
      const meanScore = g.idx.reduce((a, i) => a + Math.max(frames[i]!.laugh, frames[i]!.applause), 0) / n;
      return {
        start: round(g.start),
        end: round(g.end),
        peakDbAboveRoom: round(peak - baseline),
        meanScore: round(meanScore),
        kind: count('applause') * 2 >= n ? 'applause' : 'laugh',
        uncertain: p.detector === 'energy' || count('uncertain') * 2 > n,
      };
    });
}

/** PRD §7.1: Chuckle < 1 s, Laugh 1–3 s, Big > 3 s or any applause. */
export function strengthOf(e: { start: number; end: number; kind: 'laugh' | 'applause' }): Strength {
  const d = e.end - e.start;
  if (e.kind === 'applause' || d > STRENGTH.laughMaxSec) return 'Big';
  return d < STRENGTH.chuckleMaxSec ? 'Chuckle' : 'Laugh';
}

interface Span {
  start: number;
  end: number;
}
const overlaps = (a: Span, b: Span) => a.start < b.end && b.start < a.end;

/**
 * Lab scoring against hand labels. Precision = detected events that overlap a label;
 * recall = labels overlapped by a detected event. Null when there is nothing to divide by.
 */
export function precisionRecall(detected: Span[], labels: Span[]) {
  const truePositives = detected.filter((d) => labels.some((l) => overlaps(d, l))).length;
  const found = labels.filter((l) => detected.some((d) => overlaps(d, l))).length;
  return {
    precision: detected.length ? truePositives / detected.length : null,
    recall: labels.length ? found / labels.length : null,
    falsePositives: detected.length - truePositives,
    missed: labels.length - found,
  };
}

/** Parses yamnet_class_map.csv (index,mid,display_name; names may be quoted) into display names by index. */
export function parseClassMap(csv: string): string[] {
  const names: string[] = [];
  for (const line of csv.split(/\r?\n/).slice(1)) {
    const m = line.match(/^(\d+),[^,]*,(?:"((?:[^"]|"")*)"|(.*))$/);
    if (m) names[Number(m[1])] = (m[2]?.replace(/""/g, '"') ?? m[3] ?? '').trim();
  }
  return names;
}

/** Looks up class indices by display name (PRD §7.1: never hard-code indices). Throws if any is missing. */
export function classIndices(names: string[], wanted: readonly string[]): number[] {
  return wanted.map((w) => {
    const i = names.indexOf(w);
    if (i < 0) throw new Error(`YAMNet class not found: ${w}`);
    return i;
  });
}

const round = (x: number) => Math.round(x * 1000) / 1000;
