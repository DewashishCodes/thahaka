import type { ComedySet } from '@thahaka/shared/types';
import { db } from './db';

/** Creates the Set row at START, status 'recording'. Baseline is NaN until measured (skipped room check). */
export async function createSet(roomBaselineDb: number | null): Promise<string> {
  const set: ComedySet = {
    id: crypto.randomUUID(),
    createdAt: Date.now(),
    languages: [],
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

/** Sets left in 'recording' by a closed tab or crash (PRD §8). */
export function findUnfinishedSets(): Promise<ComedySet[]> {
  return db.sets.where('status').equals('recording').toArray();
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
  return db.transaction('rw', [db.sets, db.chunks, db.laughs, db.segments, db.jokes], () =>
    Promise.all([
      db.sets.delete(id),
      db.chunks.where('setId').equals(id).delete(),
      db.laughs.where('setId').equals(id).delete(),
      db.segments.where('setId').equals(id).delete(),
      db.jokes.where('setId').equals(id).delete(),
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
