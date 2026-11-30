import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { planChunks, type ChunkPlan } from '@thahaka/shared/chunker';
import { LAUGHS } from '@thahaka/shared/config';
import { estimateSttInr } from '@thahaka/shared/costs';
import { mmss } from '@thahaka/shared/strings';
import type { Health, SttProviderName } from '@thahaka/shared/types';
import { decodeTo16kMono } from '../analysis/decode';
import { KeyNotSetError, setVocab, transcribeChunks, type ChunkResult } from '../analysis/transcribe';
import { db } from '../db';
import { fetchHealth } from '../health';
import { loadSetAudio } from '../sets';

const NAMES: SttProviderName[] = ['bodhan', 'sarvam', 'groq'];
const LABEL = { bodhan: 'Bodhan', sarvam: 'Sarvam', groq: 'Groq Whisper' } as const;
const COMPARE_SEC = 120;

interface Column {
  state: 'idle' | 'running' | 'done' | 'key_not_set' | 'error';
  results?: ChunkResult[];
  ms?: number;
  error?: string;
}

/** Lab tab (PLAN Phase 3 task 7): the same first 2 minutes through every configured provider, side by side. */
export function CompareProviders() {
  const sets = useLiveQuery(() => db.sets.filter((s) => !s.isDemo && s.status === 'ready').reverse().sortBy('createdAt'));
  const [health, setHealth] = useState<Health | null>(null);
  const [plans, setPlans] = useState<ChunkPlan[]>([]);
  const [cols, setCols] = useState<Partial<Record<SttProviderName, Column>>>({});

  useEffect(() => void fetchHealth().then(setHealth), []);

  const run = async (setId: string) => {
    const [analysis, laughs, blob] = await Promise.all([
      db.analyses.get(setId),
      db.laughs.where('setId').equals(setId).toArray(),
      loadSetAudio(setId),
    ]);
    if (!analysis || !blob) return;
    const wave = await decodeTo16kMono(blob);
    const first = planChunks(analysis.frames, laughs, analysis.baselineDb, analysis.durationSec, analysis.hopSec)
      .filter((p) => p.start < COMPARE_SEC)
      .map((p) => ({ ...p, end: Math.min(p.end, COMPARE_SEC) }));
    setPlans(first);
    const vocab = await setVocab(setId);
    const h = health ?? (await fetchHealth());
    setCols(Object.fromEntries(NAMES.map((n) => [n, { state: h.stt[n] ? 'running' : 'key_not_set' }])));
    await Promise.all(
      NAMES.filter((n) => h.stt[n]).map(async (provider) => {
        const t0 = performance.now();
        try {
          const results = await transcribeChunks(wave, LAUGHS.sampleRate, first, { provider, vocab });
          setCols((c) => ({ ...c, [provider]: { state: 'done', results, ms: performance.now() - t0 } }));
        } catch (e) {
          const state = e instanceof KeyNotSetError ? 'key_not_set' : 'error';
          setCols((c) => ({ ...c, [provider]: { state, error: (e as Error).message } }));
        }
      }),
    );
  };

  return (
    <section className="flex flex-col gap-4">
      <p className="text-sm text-muted">
        Runs the first {COMPARE_SEC / 60} minutes of a set through every provider that has a key. Pick the one that reads most like
        how you talk, then set <code>STT_PROVIDER</code> in <code>.env</code>.
      </p>
      <select
        aria-label="Set to compare"
        className="rounded-lg border border-line bg-card p-2 text-sm"
        value=""
        onChange={(e) => e.target.value && void run(e.target.value)}
      >
        <option value="">Choose an analysed set</option>
        {sets?.map((s) => (
          <option key={s.id} value={s.id}>
            {new Date(s.createdAt).toLocaleString('en-IN')} · {mmss(s.durationSec)} {s.venue ? `· ${s.venue}` : ''}
          </option>
        ))}
      </select>
      {plans.length > 0 && (
        <p className="text-xs text-muted">
          {plans.filter((p) => !p.skip).length} chunks sent, {plans.filter((p) => p.skip).length} skipped (laughter/silence)
        </p>
      )}
      <div className="grid gap-3 md:grid-cols-3">
        {NAMES.map((n) => {
          const c = cols[n];
          return (
            <article key={n} data-provider={n} className="flex flex-col gap-2 rounded-xl border border-line bg-panel p-3 text-sm">
              <h3 className="font-semibold">{LABEL[n]}</h3>
              {!c ? (
                <p className="text-muted">{health && !health.stt[n] ? 'key not set' : '—'}</p>
              ) : c.state === 'key_not_set' ? (
                <p className="text-muted">key not set</p>
              ) : c.state === 'running' ? (
                <p className="text-muted">Transcribing…</p>
              ) : c.state === 'error' ? (
                <p className="text-dead">{c.error}</p>
              ) : (
                <>
                  <p className="text-xs text-muted">
                    {((c.ms ?? 0) / 1000).toFixed(1)} s · ≈ ₹{estimateSttInr(n, plans).toFixed(2)} for this clip
                  </p>
                  <ol className="flex flex-col gap-1">
                    {c.results
                      ?.filter((r) => r.status !== 'skipped')
                      .map((r) => (
                        <li key={r.plan.start}>
                          <span className="mr-1 text-xs tabular-nums text-muted">{mmss(r.plan.start)}</span>
                          {r.status === 'ok' ? (r.response?.textRoman ?? r.response?.text) : <i className="text-muted">({r.error})</i>}
                        </li>
                      ))}
                  </ol>
                </>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
