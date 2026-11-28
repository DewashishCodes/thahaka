import { useEffect, useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate } from 'react-router';
import { buildLaughEvents, DEFAULT_LAUGH_PARAMS, precisionRecall, strengthOf, type LaughParams } from '@thahaka/shared/laughs';
import { mmss } from '@thahaka/shared/strings';
import { analyseAudio, type AudioAnalysis } from '../analysis/analyse';
import { fixDuration } from '../audio/fixDuration';
import { CompareProviders } from '../components/CompareProviders';
import { LaughPlot, type Span } from '../components/LaughPlot';
import { db } from '../db';
import { createSetFromFile, loadSetAudio } from '../sets';

/** fromFile: an upload that isn't a set yet (it can be saved as one). */
type Source = { name: string; blob: Blob; baseline: number | null; fromFile?: boolean };

const SLIDERS: { key: keyof LaughParams; label: string; min: number; max: number; step: number; unit?: string }[] = [
  { key: 'laughScoreMin', label: 'Laugh score', min: 0.2, max: 0.95, step: 0.05 },
  { key: 'uncertainScoreMin', label: 'Uncertain score', min: 0.1, max: 0.9, step: 0.05 },
  { key: 'dbAboveRoom', label: 'dB gate (above room)', min: 0, max: 24, step: 1, unit: 'dB' },
  { key: 'mergeGapSec', label: 'Merge gap', min: 0, max: 3, step: 0.1, unit: 's' },
  { key: 'minEventSec', label: 'Min duration', min: 0, max: 3, step: 0.1, unit: 's' },
  { key: 'energyDbAbove', label: 'Energy gate (energy detector)', min: 3, max: 30, step: 1, unit: 'dB' },
];

/** Dev tool (PLAN Phase 2/3): laugh tuning and the STT provider bake-off. */
export function Lab() {
  const [tab, setTab] = useState<'laughs' | 'compare'>('laughs');
  return (
    <div className="flex flex-col gap-5 pb-10">
      <h1 className="text-2xl font-bold">Lab</h1>
      <div role="tablist" className="flex gap-2">
        {([['laughs', 'Laughs'], ['compare', 'Compare providers']] as const).map(([k, label]) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={tab === k}
            onClick={() => setTab(k)}
            className={`rounded-full px-4 py-2 text-sm ${tab === k ? 'bg-haldi font-semibold text-ink' : 'border border-line text-muted'}`}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === 'laughs' ? <LaughsTab /> : <CompareProviders />}
    </div>
  );
}

/** Tune laugh thresholds on real recordings against hand labels. */
function LaughsTab() {
  const navigate = useNavigate();
  const sets = useLiveQuery(() => db.sets.filter((s) => !s.isDemo && s.status !== 'recording').reverse().sortBy('createdAt'));
  const [source, setSource] = useState<Source | null>(null);
  const [analysis, setAnalysis] = useState<AudioAnalysis | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [params, setParams] = useState<LaughParams>(DEFAULT_LAUGH_PARAMS);
  const [baseline, setBaseline] = useState<number | null>(null);
  const [labels, setLabels] = useState<Span[]>([]);
  const [labelMode, setLabelMode] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [time, setTime] = useState(0);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const holdStart = useRef<number | null>(null);

  useEffect(() => {
    if (!source) return;
    const url = URL.createObjectURL(source.blob);
    setAudioUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [source]);

  const run = async (src: Source, cached?: AudioAnalysis) => {
    setSource(src);
    setAnalysis(null);
    setLabels([]);
    setError(null);
    try {
      let a = cached;
      if (!a) {
        setProgress(0);
        a = await analyseAudio(src.blob, src.baseline, setProgress);
      }
      setAnalysis(a);
      setBaseline(a.baselineDb);
      setParams((p) => ({ ...p, detector: a.detector }));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setProgress(null);
    }
  };

  const pickSet = async (id: string) => {
    const set = await db.sets.get(id);
    const blob = await loadSetAudio(id);
    if (!set || !blob) return setError('That set has no audio.');
    const stored = await db.analyses.get(id);
    await run({ name: set.venue ?? new Date(set.createdAt).toLocaleString('en-IN'), blob, baseline: set.roomBaselineDb }, stored);
  };

  const events = useMemo(
    () => (analysis && baseline !== null ? buildLaughEvents(analysis.frames, baseline, params) : []),
    [analysis, baseline, params],
  );
  const score = labels.length ? precisionRecall(events, labels) : null;

  const startHold = () => (holdStart.current = audio.current?.currentTime ?? null);
  const endHold = () => {
    const start = holdStart.current;
    const end = audio.current?.currentTime;
    holdStart.current = null;
    if (start === null || end === undefined) return;
    // A tap (no hold) still marks a 1 s laugh.
    setLabels((ls) => [...ls, { start, end: Math.max(end, start + 1) }].sort((a, b) => a.start - b.start));
  };

  const exportLabels = () => {
    const body = { source: source?.name, baselineDb: baseline, params, labels, events, score };
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(body, null, 2)], { type: 'application/json' }));
    a.download = `thahaka-labels-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const importLabels = async (file: File) => {
    try {
      const body = JSON.parse(await file.text()) as { labels?: Span[] };
      if (!Array.isArray(body.labels)) throw new Error('No "labels" array in that file');
      setLabels(body.labels.filter((l) => Number.isFinite(l.start) && Number.isFinite(l.end)));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const configSnippet = `laughScoreMin: ${params.laughScoreMin},\nuncertainScoreMin: ${params.uncertainScoreMin},\ndbAboveRoom: ${params.dbAboveRoom},\nmergeGapSec: ${params.mergeGapSec},\nminEventSec: ${params.minEventSec},\nenergyDbAbove: ${params.energyDbAbove},`;

  return (
    <div className="flex flex-col gap-5">
      <section className="flex flex-col gap-3 rounded-xl border border-line bg-panel p-4">
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-muted">Upload any audio file</span>
          <input
            type="file"
            accept="audio/*,video/*"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void run({ name: f.name, blob: f, baseline: null, fromFile: true });
            }}
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-muted">…or pick a recorded set</span>
          <select
            className="rounded-lg border border-line bg-ink p-2"
            value=""
            onChange={(e) => e.target.value && void pickSet(e.target.value)}
          >
            <option value="">Choose a set</option>
            {sets?.map((s) => (
              <option key={s.id} value={s.id}>
                {new Date(s.createdAt).toLocaleString('en-IN')} · {mmss(s.durationSec)} {s.venue ? `· ${s.venue}` : ''}
              </option>
            ))}
          </select>
        </label>
        {progress !== null && (
          <div aria-live="polite" className="text-sm text-muted">
            Analysing… {Math.round(progress * 100)}%
            <div className="mt-1 h-2 rounded bg-line">
              <div className="h-2 rounded bg-haldi" style={{ width: `${progress * 100}%` }} />
            </div>
          </div>
        )}
        {error && <p className="text-sm text-dead">{error}</p>}
      </section>

      {analysis && baseline !== null && (
        <>
          <p className="text-sm text-muted" data-testid="lab-summary">
            {source?.name} · {mmss(analysis.durationSec)} · detector <b>{params.detector}</b>
            {analysis.backend && ` (${analysis.backend})`} · analysed in{' '}
            {(analysis.tookMs / 1000).toFixed(1)} s · <b>{events.length}</b> laughs (
            {events.filter((e) => e.uncertain).length} uncertain)
          </p>
          {source?.fromFile && (
            <button
              type="button"
              onClick={async () => navigate(`/set/${await createSetFromFile(source.blob, analysis.durationSec)}`)}
              className="self-start rounded-lg bg-haldi px-3 py-2 text-sm font-semibold text-ink"
            >
              Save as a set (full report)
            </button>
          )}

          <LaughPlot
            durationSec={analysis.durationSec}
            peaks={analysis.peaks}
            peaksPerSec={analysis.peaksPerSec}
            frames={params.detector === 'yamnet' ? analysis.frames : undefined}
            hopSec={analysis.hopSec}
            thresholds={params.detector === 'yamnet' ? [params.laughScoreMin, params.uncertainScoreMin] : []}
            events={events}
            labels={labels}
            currentTime={time}
            zoom={zoom}
            height={180}
            onSeek={(t) => audio.current && (audio.current.currentTime = t)}
          />
          {audioUrl && (
            <audio
              ref={audio}
              controls
              src={audioUrl}
              onLoadedMetadata={fixDuration}
              onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
              className="w-full"
            />
          )}
          <label className="flex items-center gap-3 text-sm">
            Zoom
            <input type="range" min={1} max={10} step={1} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} />
            {zoom}×
          </label>

          <section className="grid gap-3 rounded-xl border border-line bg-panel p-4 sm:grid-cols-2">
            <fieldset className="flex gap-4 text-sm sm:col-span-2">
              <legend className="mb-1 text-muted">Detector</legend>
              {(['yamnet', 'energy'] as const).map((d) => (
                <label key={d} className="flex items-center gap-1">
                  <input
                    type="radio"
                    name="detector"
                    checked={params.detector === d}
                    disabled={d === 'yamnet' && analysis.detector === 'energy'}
                    onChange={() => setParams({ ...params, detector: d })}
                  />
                  {d}
                </label>
              ))}
            </fieldset>
            {SLIDERS.map((s) => (
              <label key={s.key} className="flex flex-col text-sm">
                <span className="flex justify-between text-muted">
                  {s.label}
                  <b className="text-neutral-100">
                    {String(params[s.key])}
                    {s.unit ?? ''}
                  </b>
                </span>
                <input
                  type="range"
                  aria-label={s.label}
                  min={s.min}
                  max={s.max}
                  step={s.step}
                  value={params[s.key] as number}
                  onChange={(e) => setParams({ ...params, [s.key]: Number(e.target.value) })}
                />
              </label>
            ))}
            <label className="flex flex-col text-sm">
              <span className="flex justify-between text-muted">
                Room baseline <b className="text-neutral-100">{baseline.toFixed(1)} dBFS</b>
              </span>
              <input
                type="range"
                aria-label="Room baseline"
                min={-90}
                max={-10}
                step={0.5}
                value={baseline}
                onChange={(e) => setBaseline(Number(e.target.value))}
              />
            </label>
            <button
              type="button"
              className="rounded-lg border border-line px-3 py-2 text-sm text-muted sm:col-span-2"
              onClick={() => {
                setParams({ ...DEFAULT_LAUGH_PARAMS, detector: analysis.detector });
                setBaseline(analysis.baselineDb);
              }}
            >
              Reset to defaults
            </button>
          </section>

          <section className="flex flex-col gap-3 rounded-xl border border-line bg-panel p-4">
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-2 font-semibold">
                <input type="checkbox" checked={labelMode} onChange={(e) => setLabelMode(e.target.checked)} />
                Label mode
              </label>
              <button type="button" onClick={exportLabels} className="rounded-lg border border-line px-3 py-1 text-sm">
                Export labels
              </button>
              <label className="cursor-pointer rounded-lg border border-line px-3 py-1 text-sm">
                Import labels
                <input type="file" accept="application/json" className="hidden" onChange={(e) => e.target.files?.[0] && void importLabels(e.target.files[0])} />
              </label>
            </div>
            {labelMode && (
              <button
                type="button"
                onPointerDown={startHold}
                onPointerUp={endHold}
                onPointerLeave={() => holdStart.current !== null && endHold()}
                className="select-none rounded-xl bg-ok py-6 text-lg font-bold text-ink active:scale-[0.98]"
              >
                Hold while the crowd laughs
              </button>
            )}
            {score && (
              <p data-testid="lab-score" className="text-sm">
                Precision <b>{score.precision === null ? '—' : `${Math.round(score.precision * 100)}%`}</b> · Recall{' '}
                <b>{score.recall === null ? '—' : `${Math.round(score.recall * 100)}%`}</b> · {score.falsePositives} false ·{' '}
                {score.missed} missed · {labels.length} labels
              </p>
            )}
            {labels.length > 0 && (
              <ul className="flex flex-wrap gap-2 text-xs">
                {labels.map((l, i) => (
                  <li key={`${l.start}-${i}`} className="flex items-center gap-1 rounded bg-ok/15 px-2 py-1 text-ok">
                    {mmss(l.start)}–{mmss(l.end)}
                    <button type="button" aria-label="Remove label" onClick={() => setLabels(labels.filter((_, j) => j !== i))}>
                      ×
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-xl border border-line bg-panel p-4 text-sm">
            <h2 className="mb-2 font-semibold">Detected laughs</h2>
            <ol className="flex flex-col gap-1">
              {events.map((e) => (
                <li key={e.start}>
                  <button type="button" className="text-left" onClick={() => audio.current && (audio.current.currentTime = e.start)}>
                    {mmss(e.start)} · {(e.end - e.start).toFixed(1)} s · {strengthOf(e)} · +{e.peakDbAboveRoom.toFixed(0)} dB ·
                    score {e.meanScore.toFixed(2)} {e.kind === 'applause' && '· applause'} {e.uncertain && '· uncertain'}
                  </button>
                </li>
              ))}
            </ol>
            <details className="mt-3">
              <summary className="cursor-pointer text-muted">Config snippet (paste into shared/config.ts LAUGHS)</summary>
              <pre className="mt-2 overflow-x-auto rounded bg-ink p-2 text-xs">{configSnippet}</pre>
            </details>
          </section>
        </>
      )}
    </div>
  );
}
