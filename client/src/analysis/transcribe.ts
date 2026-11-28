import { planChunks, type ChunkPlan } from '@thahaka/shared/chunker';
import { CHUNKS } from '@thahaka/shared/config';
import type { Segment, SttProviderName, TranscribeError, TranscribeResponse } from '@thahaka/shared/types';
import { encodeWav } from '../audio/wav';
import { db } from '../db';
import { loadSetAudio } from '../sets';
import { decodeTo16kMono } from './decode';

export class KeyNotSetError extends Error {
  constructor(public provider?: SttProviderName) {
    super('key_not_set');
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * POSTs one WAV chunk to /api/transcribe. Retries only when the server sent Retry-After
 * (429, provider 5xx, timeouts), at most CHUNKS.maxRetries times (PRD §7.2, §8).
 */
export async function postChunk(wav: Blob, opts: { provider?: SttProviderName; vocab: string[] }): Promise<TranscribeResponse> {
  for (let attempt = 0; ; attempt++) {
    const form = new FormData();
    form.append('file', wav, 'chunk.wav');
    if (opts.provider) form.append('provider', opts.provider);
    form.append('vocab', JSON.stringify(opts.vocab));
    let res: Response | null = null;
    try {
      res = await fetch('/api/transcribe', { method: 'POST', body: form });
    } catch {
      // Offline or server down: treat like a retryable error.
    }
    if (res?.ok) return (await res.json()) as TranscribeResponse;
    const body = res ? ((await res.json().catch(() => ({}))) as Partial<TranscribeError>) : {};
    if (body.error === 'key_not_set') throw new KeyNotSetError(body.provider);
    const retryAfter = res ? res.headers.get('retry-after') : '2';
    if (retryAfter === null || attempt >= CHUNKS.maxRetries) {
      throw new Error(body.detail ?? body.error ?? `HTTP ${res?.status ?? 'network error'}`);
    }
    await sleep(Math.min(Number(retryAfter) || 1, 60) * 1000);
  }
}

export interface ChunkResult {
  plan: ChunkPlan;
  status: Segment['status'];
  response?: TranscribeResponse;
  error?: string;
}

/** Transcribes the non-skipped chunks with CHUNKS.concurrency workers. A missing key aborts everything. */
export async function transcribeChunks(
  wave: Float32Array,
  sampleRate: number,
  plans: ChunkPlan[],
  opts: { provider?: SttProviderName; vocab: string[]; onProgress?: (fraction: number) => void },
): Promise<ChunkResult[]> {
  const results: ChunkResult[] = plans.map((plan) => ({ plan, status: plan.skip ? 'skipped' : 'untranscribed' }));
  const todo = results.filter((r) => !r.plan.skip);
  let next = 0;
  let done = 0;
  let keyMissing: KeyNotSetError | null = null;

  const worker = async () => {
    while (next < todo.length && !keyMissing) {
      const r = todo[next++]!;
      const pcm = wave.subarray(Math.round(r.plan.start * sampleRate), Math.round(r.plan.end * sampleRate));
      try {
        r.response = await postChunk(encodeWav(pcm, sampleRate), opts);
        r.status = 'ok';
      } catch (e) {
        if (e instanceof KeyNotSetError) keyMissing = e;
        else r.error = (e as Error).message;
      }
      opts.onProgress?.(++done / todo.length);
    }
  };
  await Promise.all(Array.from({ length: CHUNKS.concurrency }, worker));
  if (keyMissing) throw keyMissing;
  return results;
}

/** Vocabulary hint for providers (PRD §7.5): venue, area, the user's fixed words and titles of jokes from earlier sets. */
export async function setVocab(setId: string): Promise<string[]> {
  const set = await db.sets.get(setId);
  const words = (await db.vocab.toArray()).map((v) => v.term);
  const titles = (await db.jokes.filter((j) => j.setId !== setId && j.setId !== 'demo').toArray()).map((j) => j.title);
  return [...new Set([set?.venue, set?.area, ...words, ...titles].filter((t): t is string => !!t?.trim()))];
}

/**
 * Transcribes a set after laugh analysis: plans chunks from the stored frames and laughs, sends them,
 * and stores one Segment per chunk (ok / untranscribed / skipped).
 */
const running = new Map<string, Promise<void>>();

export function transcribeSet(setId: string, onProgress?: (fraction: number) => void): Promise<void> {
  const existing = running.get(setId);
  if (existing) return existing;
  const job = runTranscription(setId, onProgress).finally(() => running.delete(setId));
  running.set(setId, job);
  return job;
}

async function runTranscription(setId: string, onProgress?: (fraction: number) => void): Promise<void> {
  const [set, analysis, laughs, blob] = await Promise.all([
    db.sets.get(setId),
    db.analyses.get(setId),
    db.laughs.where('setId').equals(setId).toArray(),
    loadSetAudio(setId),
  ]);
  if (!set || !analysis || !blob) throw new Error('Analyse laughs first');
  const wave = await decodeTo16kMono(blob);
  const plans = planChunks(analysis.frames, laughs, analysis.baselineDb, analysis.durationSec, analysis.hopSec);
  const results = await transcribeChunks(wave, 16000, plans, { vocab: await setVocab(setId), onProgress });

  const segments: Segment[] = results.map((r, i) => ({
    id: `${setId}-s${i + 1}`,
    setId,
    start: r.plan.start,
    end: r.plan.end,
    text: r.response?.text ?? '',
    ...(r.response?.textRoman ? { textRoman: r.response.textRoman } : {}),
    status: r.status,
  }));
  const provider = results.find((r) => r.response)?.response?.provider;
  await db.transaction('rw', db.segments, db.sets, async () => {
    await db.segments.where('setId').equals(setId).delete();
    await db.segments.bulkAdd(segments);
    if (provider) await db.sets.update(setId, { sttProvider: provider });
  });
}
