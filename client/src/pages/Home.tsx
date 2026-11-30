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
    return Promise.all(
      sets.map(async (set) => ({
        set,
        jokes: await db.jokes.where('setId').equals(set.id).count(),
        laughs: await db.laughs.where('setId').equals(set.id).toArray(),
      })),
    );
  });
  const demoMeta = useLiveQuery(() => db.meta.get('demo'));
  const demo = rows?.find((r) => r.set.isDemo);
  const past = rows?.filter((r) => !r.set.isDemo && r.set.status !== 'recording') ?? [];
  const unfinished = rows?.find((r) => r.set.status === 'recording')?.set;

  return (
    <div className="flex flex-col gap-6">
      <ProviderChips />

      {unfinished && <RecoverPrompt key={unfinished.id} set={unfinished} />}

      <VoiceSetup />

      <Link
        to="/record"
        className="flex min-h-14 w-full items-center justify-center gap-3 rounded-full bg-ink text-base font-semibold text-paper transition-transform active:scale-[0.98]"
      >
        <span className="h-3 w-3 rounded-full bg-tomato" aria-hidden="true" />
        {S.recordSet}
      </Link>

      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-bold">{S.demoSet}</h2>
        {demo && <SetCard set={demo.set} badge={demoMeta?.label ?? S.sampleData} jokes={demo.jokes} laughs={demo.laughs} />}
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-bold">{S.pastSets}</h2>
        {past.length === 0 ? (
          <p className="text-sm text-muted">{S.noSetsYet}</p>
        ) : (
          past.map((r) => <SetCard key={r.set.id} set={r.set} jokes={r.jokes} laughs={r.laughs} />)
        )}
      </section>
    </div>
  );
}
