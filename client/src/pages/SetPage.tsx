import { useEffect, useState, type SyntheticEvent } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Link, useParams } from 'react-router';
import { mmss, S } from '@thahaka/shared/strings';
import { RoomChip } from '../components/RoomCheck';
import { db } from '../db';
import { loadSetAudio } from '../sets';

export function SetPage() {
  const { id = '' } = useParams();
  const set = useLiveQuery(() => db.sets.get(id).then((s) => s ?? null), [id]);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);

  useEffect(() => {
    let url: string | null = null;
    let cancelled = false;
    void loadSetAudio(id).then((blob) => {
      if (cancelled || !blob) return;
      url = URL.createObjectURL(blob);
      setAudioUrl(url);
    });
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [id]);

  // Loading; the demo may still be seeding on a first visit.
  if (set === undefined || (set === null && id === 'demo')) return null;
  if (set === null)
    return (
      <section className="py-12 text-center">
        <p className="text-muted">{S.setNotFound}</p>
        <Link to="/" className="mt-4 inline-block text-haldi underline">
          ← Home
        </Link>
      </section>
    );

  const facts: [string, string][] = [
    ['Date', new Date(set.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })],
    ['Duration', mmss(set.durationSec)],
    ['Crowd', set.crowdSize ? `${set.crowdSize} log` : '—'],
    ['Status', set.status],
  ];

  return (
    <article className="flex flex-col gap-5">
      <header>
        <h1 className="text-2xl font-bold">{[set.venue, set.area].filter(Boolean).join(', ') || 'Untitled set'}</h1>
        {Number.isFinite(set.roomBaselineDb) && (
          <div className="mt-2">
            <RoomChip baseline={set.roomBaselineDb} />
          </div>
        )}
      </header>

      {audioUrl && <audio controls src={audioUrl} onLoadedMetadata={fixDuration} className="w-full" />}

      <dl className="grid grid-cols-2 gap-3 rounded-xl border border-line bg-panel p-4 text-sm">
        {facts.map(([k, v]) => (
          <div key={k}>
            <dt className="text-muted">{k}</dt>
            <dd className="font-medium">{v}</dd>
          </div>
        ))}
      </dl>

      <p className="rounded-xl border border-dashed border-line p-4 text-center text-muted">
        {set.isDemo ? S.demoReportSoon : S.analysisSoon}
      </p>
    </article>
  );
}

/**
 * MediaRecorder WebM has no duration header, so the player shows ∞ and can't seek.
 * Seeking far past the end makes Chrome scan the file and learn the real duration.
 */
function fixDuration(e: SyntheticEvent<HTMLAudioElement>) {
  const a = e.currentTarget;
  if (a.duration !== Infinity) return;
  a.addEventListener('durationchange', () => (a.currentTime = 0), { once: true });
  a.currentTime = 1e101;
}
