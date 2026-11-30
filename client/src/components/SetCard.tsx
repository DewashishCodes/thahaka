import { useMemo } from 'react';
import { Link } from 'react-router';
import { isNoisyRoom } from '@thahaka/shared/audio';
import { HEARTBEAT, METRICS } from '@thahaka/shared/config';
import { buildHeartbeat } from '@thahaka/shared/heartbeat';
import { mmss, S } from '@thahaka/shared/strings';
import type { ComedySet, Laugh } from '@thahaka/shared/types';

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
  const line = useMemo(() => (laughs.length && set.durationSec > 0 ? buildHeartbeat(set.durationSec, laughs).path : null), [laughs, set.durationSec]);

  return (
    <Link
      to={`/set/${set.id}`}
      className="chunky block rounded-2xl bg-card p-4 transition-colors hover:border-ink/40"
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-bold tracking-tight">{[set.venue, set.area].filter(Boolean).join(', ') || S.untitledSet}</h3>
        {badge && <span className="shrink-0 rounded-md bg-ink/[0.06] px-2 py-0.5 text-xs font-medium">{badge}</span>}
      </div>
      <p className="label-mono mt-1 text-muted">{facts.join(' · ')}</p>
      {line && (
        <svg viewBox={`0 0 ${HEARTBEAT.width} ${HEARTBEAT.height}`} preserveAspectRatio="none" className="hb-reveal mt-3 h-8 w-full" aria-hidden="true">
          <path d={line} fill="none" className="stroke-ink/70" strokeWidth={1.5} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        </svg>
      )}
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
