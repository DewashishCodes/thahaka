import { CHUNKS, LAUGHS } from './config';
import type { FrameScores } from './laughs';

export interface ChunkPlan {
  start: number;
  end: number;
  /** Mostly laughter or silence: not worth sending for transcription (PRD §7.2). */
  skip: boolean;
}

interface LaughSpan {
  start: number;
  end: number;
  /** Rejected laughs (false) don't cut. */
  confirmed?: boolean | null;
  /** Unconfirmed uncertain laughs still cut, but don't count as laughter for skipping (energy mode flags speech). */
  uncertain?: boolean;
}

const EPS = 0.05;

/**
 * Splits a set into transcription chunks (PRD §7.2).
 * - Every laugh start is a mandatory cut, so a punchline never shares a chunk with the laugh after it.
 * - Between laughs, chunks stay <= CHUNKS.maxSec, cutting at the latest pause
 *   (speech < 0.3 and dB < baseline + 3 for >= 0.4 s), or hard at maxSec if there is none.
 * - A chunk is skipped when more than CHUNKS.skipFraction of its frames are laughter or silence.
 *   Only certain or confirmed laughs count as laughter here: the energy-only detector marks loud speech as uncertain.
 */
export function planChunks(
  frames: FrameScores[],
  laughs: LaughSpan[],
  baseline: number,
  durationSec: number,
  hopSec: number = LAUGHS.hopSec,
): ChunkPlan[] {
  const centre = (i: number) => i * hopSec + LAUGHS.frameSec / 2;
  const isPause = (f: FrameScores) => f.speech < CHUNKS.pauseSpeechMax && f.db < baseline + CHUNKS.pauseDbAbove;
  const kept = laughs.filter((l) => l.confirmed !== false);
  const sure = kept.filter((l) => l.confirmed === true || !l.uncertain);

  // Pause cut points: the middle of each run of pause frames lasting >= pauseMinSec.
  const pauseCuts: number[] = [];
  for (let i = 0; i < frames.length; i++) {
    if (!isPause(frames[i]!)) continue;
    let j = i;
    while (j + 1 < frames.length && isPause(frames[j + 1]!)) j++;
    if ((j - i + 1) * hopSec >= CHUNKS.pauseMinSec) pauseCuts.push((centre(i) + centre(j)) / 2);
    i = j;
  }
  const laughCuts = kept
    .map((l) => l.start)
    .filter((t) => t > EPS && t < durationSec - EPS)
    .sort((a, b) => a - b);

  const spans: { start: number; end: number }[] = [];
  for (let start = 0; start < durationSec - EPS; ) {
    const limit = Math.min(start + CHUNKS.maxSec, durationSec);
    const laugh = laughCuts.find((t) => t > start + EPS);
    let end: number;
    if (laugh !== undefined && laugh <= limit) end = laugh;
    else if (limit >= durationSec) end = durationSec;
    else {
      const pauses = pauseCuts.filter((t) => t > start + 1 && t <= limit);
      end = pauses.length ? pauses[pauses.length - 1]! : limit;
    }
    spans.push({ start: round(start), end: round(end) });
    start = end;
  }

  return spans.map(({ start, end }) => {
    let total = 0;
    let dead = 0;
    frames.forEach((f, i) => {
      const t = centre(i);
      if (t < start || t >= end) return;
      total++;
      if (isPause(f) || sure.some((l) => t >= l.start && t < l.end)) dead++;
    });
    return { start, end, skip: total > 0 && dead / total > CHUNKS.skipFraction };
  });
}

const round = (x: number) => Math.round(x * 1000) / 1000;
