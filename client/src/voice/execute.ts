import type { Command } from '@thahaka/shared/commands';
import { scoreJokes } from '@thahaka/shared/metrics';
import { normaliseTitle } from '@thahaka/shared/segmenter';
import type { Joke, Laugh, Segment } from '@thahaka/shared/types';
import { db } from '../db';

/** A word picked in the transcript, for fixWord ("galat hai, chai-wala bola tha"). */
export interface SelectedWord {
  segmentId: string;
  /** Index among the displayed text's whitespace-separated words. */
  index: number;
  word: string;
}

/** Everything a voice edit can change, so it can be undone for 10 s (PRD Step 8). */
export interface Snapshot {
  setId: string;
  jokes: Joke[];
  laughs: Laugh[];
  segments: Segment[];
  newVocab?: string;
}

export class CommandError extends Error {}

export async function snapshot(setId: string): Promise<Snapshot> {
  const [jokes, laughs, segments] = await Promise.all([
    db.jokes.where('setId').equals(setId).toArray(),
    db.laughs.where('setId').equals(setId).toArray(),
    db.segments.where('setId').equals(setId).toArray(),
  ]);
  return { setId, jokes, laughs, segments };
}

export async function restore(s: Snapshot): Promise<void> {
  await db.transaction('rw', [db.jokes, db.laughs, db.segments, db.vocab], async () => {
    await Promise.all([
      db.jokes.where('setId').equals(s.setId).delete(),
      db.laughs.where('setId').equals(s.setId).delete(),
      db.segments.where('setId').equals(s.setId).delete(),
    ]);
    await db.jokes.bulkPut(s.jokes);
    await db.laughs.bulkPut(s.laughs);
    await db.segments.bulkPut(s.segments);
    if (s.newVocab) await db.vocab.delete(s.newVocab);
  });
}

/** Renumbers jokes 1..n in time order and recomputes every score (after merge, delete or a laugh review). */
async function rescore(setId: string, jokes: Joke[]): Promise<void> {
  const laughs = await db.laughs.where('setId').equals(setId).toArray();
  const ordered = [...jokes].sort((a, b) => a.start - b.start).map((j, i) => ({ ...j, index: i + 1 }));
  const scores = scoreJokes(ordered, laughs);
  const rows = ordered.map((j, i) => ({ ...j, score: scores[i]!.score, roomRelative: scores[i]!.roomRelative, strength: scores[i]!.strength }));
  await db.transaction('rw', db.jokes, async () => {
    await db.jokes.where('setId').equals(setId).delete();
    await db.jokes.bulkPut(rows);
  });
}

const missing = (n: number) => new CommandError(`Joke ${n} nahi mila.`);

/**
 * Runs a voice edit against the set and returns the toast text. Replay is handled by the page.
 * The caller takes a snapshot first so the toast can undo it.
 */
export async function execute(cmd: Command, setId: string, selected: SelectedWord | null, snap: Snapshot): Promise<string> {
  const jokes = await db.jokes.where('setId').equals(setId).sortBy('index');
  const find = (n: number) => jokes.find((j) => j.index === n) ?? null;

  switch (cmd.intent) {
    case 'rename': {
      const j = find(cmd.joke);
      if (!j) throw missing(cmd.joke);
      await db.jokes.update(j.id, { title: cmd.title, matchKey: normaliseTitle(cmd.title) });
      return `Joke ${cmd.joke} ka naam ab “${cmd.title}”.`;
    }
    case 'tag': {
      const j = find(cmd.joke);
      if (!j) throw missing(cmd.joke);
      if (!j.tags.includes(cmd.tag)) await db.jokes.update(j.id, { tags: [...j.tags, cmd.tag] });
      return `Joke ${cmd.joke} pe #${cmd.tag} lag gaya.`;
    }
    case 'note': {
      const j = find(cmd.joke);
      if (!j) throw missing(cmd.joke);
      await db.jokes.update(j.id, { notes: [...j.notes, cmd.note] });
      return `Joke ${cmd.joke} pe note save hua.`;
    }
    case 'confirmLaugh': {
      const j = find(cmd.joke);
      if (!j) throw missing(cmd.joke);
      const laughs = await db.laughs.bulkGet(j.laughIds);
      const own = laughs.filter((l): l is Laugh => !!l);
      // The uncertain ones are what the comedian is reviewing; with none, the call applies to all of the joke's laughs.
      const target = own.some((l) => l.uncertain) ? own.filter((l) => l.uncertain) : own;
      if (!target.length) throw new CommandError(`Joke ${cmd.joke} mein koi laugh nahi hai.`);
      await db.laughs.bulkPut(target.map((l) => ({ ...l, confirmed: cmd.real })));
      await rescore(setId, jokes);
      return `Joke ${cmd.joke}: ${target.length} laugh ${cmd.real ? 'confirm' : 'reject'} kiye. Score update hua.`;
    }
    case 'merge': {
      const lo = Math.min(cmd.a, cmd.b);
      const hi = Math.max(cmd.a, cmd.b);
      const group = jokes.filter((j) => j.index >= lo && j.index <= hi);
      if (!find(lo)) throw missing(lo);
      if (!find(hi)) throw missing(hi);
      const first = group[0]!;
      const last = group[group.length - 1]!;
      const merged: Joke = {
        ...first,
        start: Math.min(...group.map((j) => j.start)),
        end: Math.max(...group.map((j) => j.end)),
        setupText: [first.setupText, ...group.slice(0, -1).map((j) => j.punchlineText), ...group.slice(1).map((j) => j.setupText)]
          .filter(Boolean)
          .join(' '),
        punchlineText: last.punchlineText,
        laughIds: group.flatMap((j) => j.laughIds),
        isCrowdWork: group.every((j) => j.isCrowdWork),
        tags: [...new Set(group.flatMap((j) => j.tags))],
        notes: group.flatMap((j) => j.notes),
      };
      await rescore(setId, [...jokes.filter((j) => !group.includes(j)), merged]);
      return `Joke ${lo} se ${hi} ab ek joke hai.`;
    }
    case 'delete': {
      if (!find(cmd.joke)) throw missing(cmd.joke);
      await rescore(setId, jokes.filter((j) => j.index !== cmd.joke));
      return `Joke ${cmd.joke} hata diya.`;
    }
    case 'fixWord': {
      if (!selected) throw new CommandError('Pehle transcript mein “Word fix” dabao aur galat word pe tap karo.');
      const seg = await db.segments.get(selected.segmentId);
      if (!seg) throw new CommandError('Woh line nahi mili.');
      const shown = (seg.textRoman ?? seg.text).split(/\s+/);
      if (selected.index >= shown.length) throw new CommandError('Woh word nahi mila.');
      shown[selected.index] = cmd.word;
      const text = shown.join(' ');
      await db.segments.update(seg.id, seg.textRoman !== undefined ? { textRoman: text } : { text });
      // Grows the vocabulary sent to the transcriber next time (PRD §7.5).
      if (!(await db.vocab.get(cmd.word))) {
        await db.vocab.put({ term: cmd.word, addedAt: Date.now() });
        snap.newVocab = cmd.word;
      }
      return `“${selected.word}” → “${cmd.word}”. Vocabulary mein add hua.`;
    }
    case 'replay':
      return 'Debrief dobara.';
  }
}
