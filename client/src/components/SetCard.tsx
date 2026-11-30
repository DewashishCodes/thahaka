import { Link } from 'react-router';
import { isNoisyRoom } from '@thahaka/shared/audio';
import { METRICS } from '@thahaka/shared/config';
import { mmss, S } from '@thahaka/shared/strings';
import type { ComedySet, Laugh } from '@thahaka/shared/types';
import { MiniWave } from './SetWaveform';

/** A set on Home: name, facts, badges and a mini laugh line. */
export function SetCard({ set, badge, jokes, laughs = [] }: { set: ComedySet; badge?: string; jokes?: number; laughs?: Laugh[] }) {
  const facts = [
    new Date(set.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
    mmss(set.durationSec),
    set.crowdSize ? S.people(set.crowdSize) : undefined,
    jokes !== undefined ? `${jokes} ${S.jokes.toLowerCase()}` : undefined,
  ].filter(Boolean);
  const noisy = Number.isFinite(set.roomBaselineDb) && isNoisyRoom(set.roomBaselineDb);
  const small = set.crowdSize !== undefined && set.crowdSize < METRICS.lowConfidenceCrowd;

  return (
    <Link
      to={`/set/${set.id}`}
      className="chunky lift block rounded-2xl bg-card p-4 hover:border-ink/40"
    >
      <div className="flex flex-wrap items-start justify-between gap-x-2 gap-y-1">
        <h3 className="font-bold tracking-tight">{[set.venue, set.area].filter(Boolean).join(', ') || S.untitledSet}</h3>
        {badge && <span className="max-w-full rounded-md bg-ink/[0.06] px-2 py-0.5 text-xs font-medium">{badge}</span>}
      </div>
      <p className="label-mono mt-1 text-muted">{facts.join(' · ')}</p>
      {laughs.length > 0 && set.durationSec > 0 && <MiniWave durationSec={set.durationSec} laughs={laughs} />}
      {(noisy || small || set.status === 'pending') && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {set.status === 'pending' && <span className="label-mono rounded-md bg-haldi px-2 py-0.5">{navigator.onLine ? S.stepLaughs : S.processingWhenOnline}</span>}
          {noisy && <span className="label-mono rounded-md border border-dead/40 px-2 py-0.5 text-dead">{S.roomNoisy}</span>}
          {small && <span className="label-mono rounded-md border border-dead/40 px-2 py-0.5 text-dead">{S.lowConfidence}</span>}
        </div>
      )}
    </Link>
  );
}
