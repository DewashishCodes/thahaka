import { scoreJokes } from '@thahaka/shared/metrics';
import { normaliseTitle, segmentJokes, segText, type DraftJoke } from '@thahaka/shared/segmenter';
import type { Joke } from '@thahaka/shared/types';
import { db } from '../db';
import { fetchHealth } from '../health';
import { KeyNotSetError, transcribeSet } from './transcribe';

export type StepKey = 'laughs' | 'transcribe' | 'jokes';
export type StepState = 'waiting' | 'running' | 'done' | 'skipped' | 'failed';
export interface StepStatus {
  state: StepState;
  progress?: number;
  note?: string;
}
export type PipelineSteps = Record<StepKey, StepStatus>;

export const initialSteps = (): PipelineSteps => ({
  laughs: { state: 'waiting' },
  transcribe: { state: 'waiting' },
  jokes: { state: 'waiting' },
});

/**
 * Splits the set into jokes: the heuristic always, then the LLM when a Groq key is set (PRD §7.3).
 * Any LLM failure keeps the heuristic. Scores come from shared/metrics; existing tags and notes carry over by title.
 */
export async function buildJokes(setId: string, useLlm: boolean): Promise<'llm' | 'heuristic'> {
  const [set, laughs, segRows, oldJokes] = await Promise.all([
    db.sets.get(setId),
    db.laughs.where('setId').equals(setId).toArray(),
    db.segments.where('setId').equals(setId).sortBy('start'),
    db.jokes.where('setId').equals(setId).toArray(),
  ]);
  let drafts = segmentJokes(laughs, segRows);
  let source: 'llm' | 'heuristic' = 'heuristic';

  const kept = laughs.filter((l) => l.confirmed !== false);
  if (useLlm && kept.length) {
    try {
      const res = await fetch('/api/segment', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          segments: segRows.map((s, index) => ({ index, start: s.start, end: s.end, text: segText(s) })).filter((s) => s.text),
          laughs: kept.map((l) => ({ id: l.id, start: l.start, end: l.end })),
          heuristicJokes: drafts.map((d) => ({ title: d.title, start: d.start, end: d.end, laughIds: d.laughIds })),
          meta: { venue: set?.venue, languages: set?.languages },
        }),
      });
      if (res.ok) {
        const { jokes } = (await res.json()) as { jokes: Omit<DraftJoke, 'index' | 'setupText' | 'punchlineText'>[] };
        drafts = jokes
          .sort((a, b) => a.start - b.start)
          .map((j, i) => {
            const punch = j.punchlineSegmentIndex >= 0 ? segRows[j.punchlineSegmentIndex] : undefined;
            return {
              ...j,
              index: i + 1,
              punchlineText: punch ? segText(punch) : '',
              setupText: segRows
                .filter((s) => s !== punch && s.start >= j.start - 0.25 && s.end <= (punch?.start ?? j.end) + 0.25)
                .map(segText)
                .filter(Boolean)
                .join(' '),
            };
          });
        source = 'llm';
      } else console.warn('LLM split unavailable, keeping the heuristic', res.status);
    } catch (e) {
      console.warn('LLM split failed, keeping the heuristic', e);
    }
  }

  const scores = scoreJokes(drafts, laughs);
  const carried = new Map(oldJokes.map((j) => [j.matchKey, j]));
  const rows: Joke[] = drafts.map((d, i) => {
    const matchKey = normaliseTitle(d.title);
    const prev = carried.get(matchKey);
    return {
      id: `${setId}-j${d.index}`,
      setId,
      index: d.index,
      title: d.title,
      start: d.start,
      end: d.end,
      setupText: d.setupText,
      punchlineText: d.punchlineText,
      laughIds: d.laughIds,
      score: scores[i]!.score,
      roomRelative: scores[i]!.roomRelative,
      strength: scores[i]!.strength,
      isCrowdWork: d.isCrowdWork,
      tags: prev?.tags ?? [],
      notes: prev?.notes ?? [],
      matchKey,
    };
  });
  await db.transaction('rw', db.jokes, async () => {
    await db.jokes.where('setId').equals(setId).delete();
    await db.jokes.bulkAdd(rows);
  });
  return source;
}

const running = new Map<string, Promise<void>>();

/**
 * PRD Step 5: laughs -> transcribe -> jokes -> ready. Each step is independent: a failed or skipped step
 * never blocks the next. Steps whose output already exists are not redone (safe after a reload).
 */
export function runPipeline(setId: string, onSteps: (s: PipelineSteps) => void): Promise<void> {
  const existing = running.get(setId);
  if (existing) return existing;
  const job = run(setId, onSteps).finally(() => running.delete(setId));
  running.set(setId, job);
  return job;
}

async function run(setId: string, onSteps: (s: PipelineSteps) => void) {
  const steps = initialSteps();
  const update = (k: StepKey, s: StepStatus) => {
    steps[k] = s;
    onSteps({ ...steps });
  };
  await db.sets.update(setId, { status: 'analysing' });
  const health = await fetchHealth();

  // 1. Laughs (TF.js loads only here)
  if (await db.analyses.get(setId)) update('laughs', { state: 'done' });
  else {
    update('laughs', { state: 'running', progress: 0 });
    try {
      const { analyseLaughs } = await import('./analyse');
      await analyseLaughs(setId, (p) => update('laughs', { state: 'running', progress: p }));
      update('laughs', { state: 'done' });
    } catch (e) {
      update('laughs', { state: 'failed', note: (e as Error).message });
    }
  }

  // 2. Transcript
  if ((await db.segments.where('setId').equals(setId).count()) > 0) update('transcribe', { state: 'done' });
  else if (!health.stt[health.sttDefault]) update('transcribe', { state: 'skipped', note: 'key not set' });
  else if (steps.laughs.state === 'failed') update('transcribe', { state: 'skipped', note: 'needs laugh analysis' });
  else {
    update('transcribe', { state: 'running', progress: 0 });
    try {
      await transcribeSet(setId, (p) => update('transcribe', { state: 'running', progress: p }));
      update('transcribe', { state: 'done' });
    } catch (e) {
      update('transcribe', e instanceof KeyNotSetError ? { state: 'skipped', note: 'key not set' } : { state: 'failed', note: (e as Error).message });
    }
  }

  // 3. Jokes + scores
  update('jokes', { state: 'running' });
  try {
    const source = await buildJokes(setId, health.llm);
    update('jokes', { state: 'done', note: source === 'llm' ? 'AI split' : 'heuristic split' });
  } catch (e) {
    update('jokes', { state: 'failed', note: (e as Error).message });
  }

  await db.sets.update(setId, { status: steps.laughs.state === 'failed' ? 'error' : 'ready' });
}
