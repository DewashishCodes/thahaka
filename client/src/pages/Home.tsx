import { useLiveQuery } from 'dexie-react-hooks';
import { Link } from 'react-router';
import { S } from '@thahaka/shared/strings';
import { ProviderChips } from '../components/ProviderChips';
import { RecoverPrompt } from '../components/RecoverPrompt';
import { SetCard } from '../components/SetCard';
import { Reveal } from '../components/Reveal';
import { LiveWaveform } from '../components/Waveforms';
import { VoiceSetup } from '../components/VoiceSetup';
import { GrinMark } from '../Layout';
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
    <div className="flex flex-col gap-7">
      <section className="hb-rise relative overflow-hidden rounded-3xl bg-ink px-5 pb-16 pt-6 text-paper">
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-5 bottom-3 h-10 text-haldi opacity-60">
          <LiveWaveform active bars={44} />
        </div>
        <div className="relative flex items-start justify-between gap-4">
          <div>
            <p className="text-2xl font-bold leading-tight tracking-tight">{S.heroTitle}</p>
            <p className="mt-2 max-w-xs text-sm text-paper/70">{S.heroBody}</p>
          </div>
          <span className="float-y shrink-0 text-haldi">
            <GrinMark size={56} className="grin-laugh" />
          </span>
        </div>
        <div className="relative mt-4">
          <ProviderChips dark />
        </div>
      </section>

      {unfinished && <RecoverPrompt key={unfinished.id} set={unfinished} />}

      <Reveal>
        <VoiceSetup />
      </Reveal>

      <Reveal>
        <Link
          to="/record"
          className="lift group flex min-h-16 w-full items-center justify-center gap-3 rounded-full bg-ink text-lg font-semibold text-paper"
        >
          <span className="relative flex h-4 w-4 items-center justify-center" aria-hidden="true">
            <span className="absolute h-4 w-4 animate-ping rounded-full bg-tomato/60" />
            <span className="relative h-3 w-3 rounded-full bg-tomato" />
          </span>
          {S.recordSet}
          <span className="transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true">
            →
          </span>
        </Link>
      </Reveal>

      <Reveal>
        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-bold">{S.demoSet}</h2>
          {demo && <SetCard set={demo.set} badge={demoMeta?.label ?? S.sampleData} jokes={demo.jokes} laughs={demo.laughs} />}
        </section>
      </Reveal>

      <Reveal>
        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-bold">{S.pastSets}</h2>
          {past.length === 0 ? (
            <p className="text-sm text-muted">{S.noSetsYet}</p>
          ) : (
            past.map((r) => <SetCard key={r.set.id} set={r.set} jokes={r.jokes} laughs={r.laughs} />)
          )}
        </section>
      </Reveal>
    </div>
  );
}

