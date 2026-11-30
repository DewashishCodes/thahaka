import { useState, type FormEvent } from 'react';
import { SETUP } from '@thahaka/shared/config';
import { S } from '@thahaka/shared/strings';
import type { ComedySet } from '@thahaka/shared/types';
import { db } from '../db';

/** Fix venue, area or crowd after the set (the crowd drives the "small room" badge, PRD §7.4). */
export function SetInfoEditor({ set }: { set: ComedySet }) {
  const [open, setOpen] = useState(false);
  if (!open)
    return (
      <button type="button" onClick={() => setOpen(true)} className="label-mono min-h-11 rounded-full border-2 border-ink bg-card px-3">
        {S.editSetInfo}
      </button>
    );

  const save = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const text = (k: string) => String(f.get(k) ?? '').trim() || undefined;
    const crowd = Number(f.get('crowd'));
    await db.sets.update(set.id, {
      venue: text('venue'),
      area: text('area'),
      crowdSize: Number.isInteger(crowd) && crowd >= SETUP.crowdMin && crowd <= SETUP.crowdMax ? crowd : undefined,
    });
    setOpen(false);
  };

  return (
    <form onSubmit={(e) => void save(e)} className="mt-2 grid w-full grid-cols-3 gap-2 text-sm">
      {(
        [
          ['venue', S.fieldVenue, set.venue ?? ''],
          ['area', S.fieldArea, set.area ?? ''],
          ['crowd', S.fieldCrowd, set.crowdSize ? String(set.crowdSize) : ''],
        ]
      ).map(([name, label, value]) => (
        <label key={name} className="flex flex-col gap-1">
          <span className="label-mono text-muted">{label}</span>
          <input name={name} defaultValue={value} inputMode={name === 'crowd' ? 'numeric' : undefined} className="min-h-11 rounded-lg border-2 border-ink bg-card px-2 font-bold" />
        </label>
      ))}
      <div className="col-span-3 flex gap-2">
        <button type="submit" className="min-h-11 flex-1 rounded-lg bg-haldi font-semibold text-ink">
          {S.save}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="min-h-11 flex-1 rounded-lg ring-1 ring-line">
          {S.cancel}
        </button>
      </div>
    </form>
  );
}
