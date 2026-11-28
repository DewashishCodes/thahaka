import { useState } from 'react';
import { useNavigate } from 'react-router';
import { mmss, S } from '@thahaka/shared/strings';
import type { ComedySet } from '@thahaka/shared/types';
import { deleteSet, recoverSet } from '../sets';

/** PRD §8: a set left in 'recording' by a closed tab or crash. Recover rebuilds it from its saved chunks. */
export function RecoverPrompt({ set }: { set: ComedySet }) {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  const recover = async () => {
    setBusy(true);
    if (await recoverSet(set.id)) navigate(`/set/${set.id}`);
    else setBusy(false); // nothing was saved; the empty set is gone
  };

  return (
    <section role="alert" className="rounded-xl border border-haldi/60 bg-haldi/10 p-4">
      <p className="font-semibold">{S.recoverPrompt}</p>
      <p className="mt-1 text-sm text-muted">
        {new Date(set.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })} · ~{mmss(set.durationSec)} saved
      </p>
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={recover}
          className="flex-1 rounded-lg bg-haldi px-3 py-3 font-semibold text-ink disabled:opacity-50"
        >
          {S.recoverYes}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => void deleteSet(set.id)}
          className="flex-1 rounded-lg border border-line px-3 py-3 text-muted disabled:opacity-50"
        >
          {S.recoverNo}
        </button>
      </div>
    </section>
  );
}
