import { useEffect, useState } from 'react';
import { S } from '@thahaka/shared/strings';
import type { DemoBundle } from '@thahaka/shared/types';
import { ProviderChips } from '../components/ProviderChips';
import { SetCard } from '../components/SetCard';

export function Home() {
  const [demo, setDemo] = useState<DemoBundle | null>(null);

  useEffect(() => {
    fetch('/demo/demo-set.json')
      .then((r) => r.json() as Promise<DemoBundle>)
      .then(setDemo)
      .catch(() => setDemo(null));
  }, []);

  return (
    <div className="flex flex-col gap-6">
      <ProviderChips />

      {/* Enabled in Phase 1 (recorder). */}
      <button
        type="button"
        disabled
        className="w-full rounded-2xl bg-haldi py-6 text-xl font-bold text-ink disabled:opacity-50"
        title="Coming in Phase 1"
      >
        🎤 {S.recordSet}
      </button>

      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">{S.demoSet}</h2>
        {demo && <SetCard set={demo.set} badge={demo.label} jokes={demo.jokes.length} />}
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">{S.pastSets}</h2>
        <p className="text-sm text-muted">{S.noSetsYet}</p>
      </section>
    </div>
  );
}
