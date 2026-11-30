import Dexie, { type EntityTable, type Table } from 'dexie';
import type { Analysis, Chunk, ComedySet, DemoBundle, Joke, Laugh, Segment, Vocab } from '@thahaka/shared/types';

/** Which demo bundle is seeded, so a new bundle replaces an old one. */
export interface DemoMeta {
  key: 'demo';
  version: string;
  label: string;
  labelLink?: DemoBundle['labelLink'];
  /** URL of the demo recording, if the bundle has one. */
  audio?: string;
}

export const db = new Dexie('thahaka') as Dexie & {
  sets: EntityTable<ComedySet, 'id'>;
  chunks: Table<Chunk, [string, number]>;
  laughs: EntityTable<Laugh, 'id'>;
  segments: EntityTable<Segment, 'id'>;
  jokes: EntityTable<Joke, 'id'>;
  vocab: EntityTable<Vocab, 'term'>;
  meta: EntityTable<DemoMeta, 'key'>;
  analyses: EntityTable<Analysis, 'setId'>;
};

// PRD §10 tables. Booleans (isDemo, uncertain) can't be IndexedDB keys, so they're filtered, not indexed.
db.version(1).stores({
  sets: 'id, createdAt, status',
  chunks: '[setId+seq], setId',
  laughs: 'id, setId',
  segments: 'id, setId',
  jokes: 'id, setId, matchKey',
  vocab: 'term',
  meta: 'key',
});
// v2 (Phase 2): laugh analysis frames per set.
db.version(2).stores({ analyses: 'setId' });

/** Loads client/public/demo/demo-set.json into Dexie on first visit, or when the bundle's version changes. */
export async function seedDemo(): Promise<void> {
  const bundle = (await (await fetch('/demo/demo-set.json')).json()) as DemoBundle;
  const current = await db.meta.get('demo');
  if (current?.version === bundle.version && (await db.sets.get(bundle.set.id))) return;

  await db.transaction('rw', [db.sets, db.laughs, db.segments, db.jokes, db.meta, db.analyses], async () => {
    const id = bundle.set.id;
    await Promise.all([
      db.laughs.where('setId').equals(id).delete(),
      db.segments.where('setId').equals(id).delete(),
      db.jokes.where('setId').equals(id).delete(),
      db.analyses.delete(id),
    ]);
    await db.sets.put(bundle.set);
    await db.laughs.bulkPut(bundle.laughs);
    await db.segments.bulkPut(bundle.segments);
    await db.jokes.bulkPut(bundle.jokes);
    if (bundle.analysis) await db.analyses.put({ ...bundle.analysis, setId: id });
    await db.meta.put({ key: 'demo', version: bundle.version, label: bundle.label, labelLink: bundle.labelLink, audio: bundle.audio });
  });
}
