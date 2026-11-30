import { Link } from 'react-router';
import { isNoisyRoom } from '@thahaka/shared/audio';
import { METRICS } from '@thahaka/shared/config';
import { mmss, S } from '@thahaka/shared/strings';
import type { ComedySet } from '@thahaka/shared/types';

export function SetCard({ set, badge, jokes }: { set: ComedySet; badge?: string; jokes?: number }) {
  const facts = [
    new Date(set.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
    mmss(set.durationSec),
    set.crowdSize ? `${set.crowdSize} log` : undefined,
    jokes !== undefined ? `${jokes} jokes` : undefined,
  ].filter(Boolean);
  const noisy = Number.isFinite(set.roomBaselineDb) && isNoisyRoom(set.roomBaselineDb);
  const small = set.crowdSize !== undefined && set.crowdSize < METRICS.lowConfidenceCrowd;

  return (
    <Link
      to={`/set/${set.id}`}
      className="block rounded-xl border border-line bg-panel p-4 transition-colors hover:border-haldi/60"
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-semibold">{[set.venue, set.area].filter(Boolean).join(', ') || 'Untitled set'}</h3>
        {badge && <span className="rounded bg-haldi/15 px-2 py-0.5 text-xs font-medium text-ochre">{badge}</span>}
      </div>
      <p className="mt-1 text-sm text-muted">{facts.join(' · ')}</p>
      {(noisy || small || set.status === 'pending') && (
        <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
          {set.status === 'pending' && <span className="rounded bg-haldi/15 px-2 py-0.5 text-ochre">{navigator.onLine ? S.stepLaughs : S.processingWhenOnline}</span>}
          {noisy && <span className="rounded bg-dead/10 px-2 py-0.5 text-dead">{S.roomNoisy}</span>}
          {small && <span className="rounded bg-dead/10 px-2 py-0.5 text-dead">{S.lowConfidence}</span>}
        </div>
      )}
    </Link>
  );
}
