import { baselineDb } from '@thahaka/shared/audio';
import { LAUGHS, ROOM } from '@thahaka/shared/config';
import { buildLaughEvents, DEFAULT_LAUGH_PARAMS, type FrameScores } from '@thahaka/shared/laughs';
import type { Analysis, Laugh } from '@thahaka/shared/types';
import { db } from '../db';
import { loadSetAudio } from '../sets';
import { decodeTo16kMono, peaks } from './decode';
import { energyFrames, yamnetBackend, yamnetFrames } from './yamnet';

export const PEAKS_PER_SEC = 20;

export interface AudioAnalysis extends Omit<Analysis, 'setId' | 'analysedAt'> {}

/** Baseline when none was measured: median dB of the recording's first ROOM.checkSec (PRD §6 Step 3). */
export function fallbackBaseline(frames: FrameScores[]): number {
  const n = Math.max(1, Math.round(ROOM.checkSec / LAUGHS.hopSec));
  return baselineDb(frames.slice(0, n).map((f) => f.db));
}

/**
 * Decode -> 16 kHz -> YAMNet (or energy) frames. Falls back to energy-only if the model can't load,
 * so a set always gets laugh candidates (marked uncertain).
 */
export async function analyseAudio(
  blob: Blob,
  knownBaseline: number | null,
  onProgress?: (fraction: number) => void,
): Promise<AudioAnalysis> {
  const t0 = performance.now();
  const wave = await decodeTo16kMono(blob);
  onProgress?.(0.05);
  let detector = LAUGHS.detector;
  let frames: FrameScores[];
  let backend = '';
  if (detector === 'yamnet') {
    try {
      frames = await yamnetFrames(wave, (f) => onProgress?.(0.05 + f * 0.95));
      backend = await yamnetBackend();
    } catch (err) {
      console.warn('YAMNet unavailable, using energy-only detector', err);
      detector = 'energy';
      frames = energyFrames(wave);
    }
  } else frames = energyFrames(wave);
  onProgress?.(1);
  return {
    detector,
    backend,
    baselineDb: knownBaseline !== null && Number.isFinite(knownBaseline) ? knownBaseline : fallbackBaseline(frames),
    durationSec: wave.length / LAUGHS.sampleRate,
    hopSec: LAUGHS.hopSec,
    frames,
    peaks: peaks(wave, LAUGHS.sampleRate, PEAKS_PER_SEC),
    peaksPerSec: PEAKS_PER_SEC,
    tookMs: Math.round(performance.now() - t0),
  };
}

const running = new Map<string, Promise<void>>();

/** Runs laugh analysis for a recorded set and stores Analysis + Laugh rows. Status: analysing -> ready (or error). */
export function analyseSet(setId: string, onProgress?: (fraction: number) => void): Promise<void> {
  const existing = running.get(setId);
  if (existing) return existing;
  const job = (async () => {
    const set = await db.sets.get(setId);
    const blob = await loadSetAudio(setId);
    if (!set || !blob) throw new Error('Set has no audio');
    await db.sets.update(setId, { status: 'analysing' });
    try {
      const a = await analyseAudio(blob, set.roomBaselineDb, onProgress);
      const events = buildLaughEvents(a.frames, a.baselineDb, { ...DEFAULT_LAUGH_PARAMS, detector: a.detector });
      const laughs: Laugh[] = events.map((e, i) => ({ id: `${setId}-l${i + 1}`, setId, ...e, confirmed: null }));
      await db.transaction('rw', [db.sets, db.laughs, db.analyses], async () => {
        await db.laughs.where('setId').equals(setId).delete();
        await db.laughs.bulkAdd(laughs);
        await db.analyses.put({ ...a, setId, analysedAt: Date.now() });
        await db.sets.update(setId, {
          status: 'ready',
          durationSec: a.durationSec,
          roomBaselineDb: a.baselineDb,
        });
      });
    } catch (err) {
      await db.sets.update(setId, { status: 'error' });
      throw err;
    }
  })().finally(() => running.delete(setId));
  running.set(setId, job);
  return job;
}
