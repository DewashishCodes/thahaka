import { Link } from 'react-router';
import { mmss } from '@thahaka/shared/strings';
import type { ComedySet } from '@thahaka/shared/types';

export function SetCard({ set, badge, jokes }: { set: ComedySet; badge?: string; jokes?: number }) {
  const facts = [
    new Date(set.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
    mmss(set.durationSec),
    set.crowdSize ? `${set.crowdSize} log` : undefined,
    jokes !== undefined ? `${jokes} jokes` : undefined,
  ].filter(Boolean);

  return (
    <Link
      to={`/set/${set.id}`}
      className="block rounded-xl border border-line bg-panel p-4 transition-colors hover:border-haldi/60"
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-semibold">{[set.venue, set.area].filter(Boolean).join(', ') || 'Untitled set'}</h3>
        {badge && <span className="rounded bg-haldi/15 px-2 py-0.5 text-xs font-medium text-haldi">{badge}</span>}
      </div>
      <p className="mt-1 text-sm text-muted">{facts.join(' · ')}</p>
    </Link>
  );
}
