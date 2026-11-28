import { useEffect, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Link, useParams } from 'react-router';
import { strengthOf } from '@thahaka/shared/laughs';
import { mmss, S } from '@thahaka/shared/strings';
import { KeyNotSetError, transcribeSet } from '../analysis/transcribe';
import { fixDuration } from '../audio/fixDuration';
import { LaughPlot } from '../components/LaughPlot';
import { RoomChip } from '../components/RoomCheck';
import { Transcript } from '../components/Transcript';
import { db } from '../db';
import { fetchHealth } from '../health';
import { loadSetAudio } from '../sets';

export function SetPage() {
  const { id = '' } = useParams();
  const set = useLiveQuery(() => db.sets.get(id).then((s) => s ?? null), [id]);
  const laughs = useLiveQuery(() => db.laughs.where('setId').equals(id).sortBy('start'), [id]);
  const analysis = useLiveQuery(() => db.analyses.get(id), [id]);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [time, setTime] = useState(0);
  const audio = useRef<HTMLAudioElement>(null);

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

  const needsAnalysis = !!set && !set.isDemo && (set.status === 'pending' || set.status === 'analysing');
  const runAnalysis = () => {
    setFailure(null);
    setProgress(0);
    // TF.js loads only when a set actually needs analysing.
    import('../analysis/analyse')
      .then(({ analyseSet }) => analyseSet(id, setProgress))
      .catch((e: unknown) => setFailure(e instanceof Error ? e.message : String(e)))
      .finally(() => setProgress(null));
  };

  // After STOP (status pending), or a reload mid-analysis (stale 'analysing'), analyse automatically.
  useEffect(() => {
    if (needsAnalysis) runAnalysis();
  }, [id, needsAnalysis]);

  // Then transcribe once: any stored segment (ok, untranscribed or skipped) means it already ran.
  const segments = useLiveQuery(() => db.segments.where('setId').equals(id).sortBy('start'), [id]);
  const [tProgress, setTProgress] = useState<number | null>(null);
  const [tState, setTState] = useState<'idle' | 'key_not_set' | 'error'>('idle');
  const needsTranscript = !!set && !set.isDemo && set.status === 'ready' && segments?.length === 0;
  const runTranscription = async () => {
    setTState('idle');
    const health = await fetchHealth();
    if (!health.stt[health.sttDefault]) return setTState('key_not_set');
    setTProgress(0);
    try {
      await transcribeSet(id, setTProgress);
    } catch (e) {
      setTState(e instanceof KeyNotSetError ? 'key_not_set' : 'error');
      console.error('Transcription failed', e);
    } finally {
      setTProgress(null);
    }
  };
  useEffect(() => {
    if (needsTranscript) void runTranscription();
  }, [id, needsTranscript]);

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
    ['Laughs', laughs ? String(laughs.length) : '—'],
  ];
  const seek = (t: number) => {
    if (!audio.current) return;
    audio.current.currentTime = t;
    void audio.current.play().catch(() => {});
  };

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

      {progress !== null && (
        <div aria-live="polite" className="rounded-xl border border-line bg-panel p-4">
          <p>
            {S.stepLaughs} <span className="text-muted">{Math.round(progress * 100)}%</span>
          </p>
          <div className="mt-2 h-2 rounded bg-line">
            <div className="h-2 rounded bg-haldi transition-[width]" style={{ width: `${progress * 100}%` }} />
          </div>
        </div>
      )}

      {(failure || set.status === 'error') && progress === null && (
        <div role="alert" className="rounded-xl border border-dead/50 bg-dead/10 p-4 text-sm">
          <p>Analysis failed{failure ? `: ${failure}` : ''}.</p>
          <button type="button" onClick={runAnalysis} className="mt-2 rounded-lg bg-dead px-3 py-2 font-semibold text-white">
            Retry
          </button>
        </div>
      )}

      {tProgress !== null && (
        <div aria-live="polite" className="rounded-xl border border-line bg-panel p-4">
          <p>
            {S.stepTranscribe} <span className="text-muted">{Math.round(tProgress * 100)}%</span>
          </p>
          <div className="mt-2 h-2 rounded bg-line">
            <div className="h-2 rounded bg-haldi transition-[width]" style={{ width: `${tProgress * 100}%` }} />
          </div>
        </div>
      )}
      {tState === 'key_not_set' && (
        <p className="rounded-xl border border-dashed border-line p-4 text-center text-muted">{S.transcriptUnavailable}</p>
      )}
      {tState === 'error' && (
        <div role="alert" className="rounded-xl border border-dead/50 bg-dead/10 p-4 text-sm">
          <p>Transcription failed.</p>
          <button type="button" onClick={() => void runTranscription()} className="mt-2 rounded-lg bg-dead px-3 py-2 font-semibold text-white">
            Retry
          </button>
        </div>
      )}
      {segments && segments.some((s) => s.status !== 'skipped') && (
        <Transcript segments={segments} currentTime={audioUrl ? time : undefined} onSeek={audioUrl ? seek : undefined} />
      )}

      {laughs && (analysis || set.isDemo) && (
        <LaughPlot
          durationSec={analysis?.durationSec ?? set.durationSec}
          peaks={analysis?.peaks ?? []}
          peaksPerSec={analysis?.peaksPerSec ?? 1}
          events={laughs}
          currentTime={audioUrl ? time : undefined}
          onSeek={audioUrl ? seek : undefined}
        />
      )}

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

      <dl className="grid grid-cols-2 gap-3 rounded-xl border border-line bg-panel p-4 text-sm">
        {facts.map(([k, v]) => (
          <div key={k}>
            <dt className="text-muted">{k}</dt>
            <dd className="font-medium">{v}</dd>
          </div>
        ))}
      </dl>

      {laughs && laughs.length > 0 && (
        <ol className="flex flex-col gap-1 rounded-xl border border-line bg-panel p-4 text-sm" aria-label="Laughs">
          {laughs.map((l) => (
            <li key={l.id}>
              <button type="button" className="text-left disabled:cursor-default" disabled={!audioUrl} onClick={() => seek(l.start)}>
                <span className="tabular-nums text-muted">{mmss(l.start)}</span> · {strengthOf(l)} ·{' '}
                {(l.end - l.start).toFixed(1)} s · +{l.peakDbAboveRoom.toFixed(0)} dB
                {l.kind === 'applause' && ' · applause'}
                {l.uncertain && <span className="text-muted"> · uncertain</span>}
              </button>
            </li>
          ))}
        </ol>
      )}

      {set.status === 'ready' && laughs?.length === 0 && (
        <p className="text-center text-muted">Koi laugh nahi mila. Lab mein thresholds check karo.</p>
      )}

      {set.isDemo && <p className="rounded-xl border border-dashed border-line p-4 text-center text-muted">{S.demoReportSoon}</p>}
    </article>
  );
}
