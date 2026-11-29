import type { SetupInfo } from '@thahaka/shared/setupParser';
import type { Analysis, ComedySet, Joke, Laugh, Segment } from '@thahaka/shared/types';
import { db } from './db';

/** Creates the Set row at START, status 'recording'. Baseline is NaN until measured (skipped room check). */
export async function createSet(roomBaselineDb: number | null, setup: SetupInfo = {}): Promise<string> {
  const set: ComedySet = {
    id: crypto.randomUUID(),
    createdAt: Date.now(),
    venue: setup.venue,
    area: setup.area,
    crowdSize: setup.crowdSize,
    languages: setup.languages ?? [],
    durationSec: 0,
    roomBaselineDb: roomBaselineDb ?? NaN,
    status: 'recording',
    isDemo: false,
  };
  await db.sets.add(set);
  return set.id;
}

/** Marks a stopped recording as waiting for analysis. */
export function finishSet(id: string, durationSec: number, roomBaselineDb: number) {
  return db.sets.update(id, { status: 'pending', durationSec, roomBaselineDb });
}

/** Keeps whatever chunks were saved. A set with no chunks has nothing to recover and is removed. */
export async function recoverSet(id: string): Promise<boolean> {
  const n = await db.chunks.where('setId').equals(id).count();
  if (n === 0) {
    await deleteSet(id);
    return false;
  }
  await db.sets.update(id, { status: 'pending' });
  return true;
}

export function deleteSet(id: string) {
  return db.transaction('rw', [db.sets, db.chunks, db.laughs, db.segments, db.jokes, db.analyses], () =>
    Promise.all([
      db.sets.delete(id),
      db.chunks.where('setId').equals(id).delete(),
      db.laughs.where('setId').equals(id).delete(),
      db.segments.where('setId').equals(id).delete(),
      db.jokes.where('setId').equals(id).delete(),
      db.analyses.delete(id),
    ]),
  );
}

/** Rebuilds the recording from its chunks, in order. Null if none were saved. */
export async function loadSetAudio(id: string): Promise<Blob | null> {
  const chunks = await db.chunks.where('[setId+seq]').between([id, -Infinity], [id, Infinity]).toArray();
  if (!chunks.length) return null;
  return new Blob(
    chunks.map((c) => c.blob),
    { type: chunks[0]!.blob.type || 'audio/webm' },
  );
}

/**
 * Turns an uploaded recording (e.g. a phone voice memo of a set) into a set: one chunk holding the whole file,
 * status 'pending' so the set page runs the full pipeline. No room check, so the first 10 s become the baseline.
 */
export async function createSetFromFile(file: Blob, durationSec: number): Promise<string> {
  const id = crypto.randomUUID();
  await db.transaction('rw', db.sets, db.chunks, async () => {
    await db.sets.add({ id, createdAt: Date.now(), languages: [], durationSec, roomBaselineDb: NaN, status: 'pending', isDemo: false });
    await db.chunks.add({ setId: id, seq: 0, blob: file });
  });
  return id;
}

/** One JSON file with everything build-demo needs: the report rows plus the audio as base64. */
export interface DemoExport {
  set: ComedySet;
  laughs: Laugh[];
  segments: Segment[];
  jokes: Joke[];
  analysis?: Analysis;
  audio: { mime: string; base64: string };
}

export async function exportSetForDemo(id: string): Promise<DemoExport> {
  const [set, laughs, segments, jokes, analysis, blob] = await Promise.all([
    db.sets.get(id),
    db.laughs.where('setId').equals(id).toArray(),
    db.segments.where('setId').equals(id).toArray(),
    db.jokes.where('setId').equals(id).toArray(),
    db.analyses.get(id),
    loadSetAudio(id),
  ]);
  if (!set || !blob) throw new Error('Set has no audio');
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return { set, laughs, segments, jokes, analysis, audio: { mime: blob.type, base64: btoa(bin) } };
}
