import { useLiveQuery } from 'dexie-react-hooks';
import { Link } from 'react-router';
import { S } from '@thahaka/shared/strings';
import { ProviderChips } from '../components/ProviderChips';
import { RecoverPrompt } from '../components/RecoverPrompt';
import { SetCard } from '../components/SetCard';
import { VoiceSetup } from '../components/VoiceSetup';
import { db } from '../db';

export function Home() {
  const rows = useLiveQuery(async () => {
    const sets = await db.sets.orderBy('createdAt').reverse().toArray();
    return Promise.all(sets.map(async (set) => ({ set, jokes: await db.jokes.where('setId').equals(set.id).count() })));
  });
  const demoMeta = useLiveQuery(() => db.meta.get('demo'));
  const demo = rows?.find((r) => r.set.isDemo);
  const past = rows?.filter((r) => !r.set.isDemo && r.set.status !== 'recording') ?? [];
  const unfinished = rows?.find((r) => r.set.status === 'recording')?.set;

  return (
    <div className="flex flex-col gap-6">
      <h1 className="sr-only">Thahaka: stand-up set analyser</h1>
      <ProviderChips />

      {unfinished && <RecoverPrompt key={unfinished.id} set={unfinished} />}

      <VoiceSetup />

      <Link
        to="/record"
        className="block w-full rounded-2xl bg-haldi py-6 text-center text-xl font-bold text-ink active:scale-[0.98]"
      >
        🎤 {S.recordSet}
      </Link>

      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">{S.demoSet}</h2>
        {demo && <SetCard set={demo.set} badge={demoMeta?.label ?? S.sampleData} jokes={demo.jokes} />}
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">{S.pastSets}</h2>
        {past.length === 0 ? (
          <p className="text-sm text-muted">{S.noSetsYet}</p>
        ) : (
          past.map((r) => <SetCard key={r.set.id} set={r.set} jokes={r.jokes} />)
        )}
      </section>
    </div>
  );
}
