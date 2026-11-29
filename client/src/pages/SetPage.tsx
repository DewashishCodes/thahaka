import { useEffect, useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Link, useParams } from 'react-router';
import { debriefFor } from '@thahaka/shared/debrief';
import { summarize } from '@thahaka/shared/metrics';
import { S } from '@thahaka/shared/strings';
import type { Health } from '@thahaka/shared/types';
import { initialSteps, retranscribe, runPipeline, type PipelineSteps } from '../analysis/pipeline';
import { fixDuration } from '../audio/fixDuration';
import { LaughPlot } from '../components/LaughPlot';
import { JokeCard, LowConfidenceBadge, PipelineProgress, SummaryBar } from '../components/Report';
import { RoomChip } from '../components/RoomCheck';
import { SetInfoEditor } from '../components/SetInfoEditor';
import { Transcript } from '../components/Transcript';
import { VoiceCommands } from '../components/VoiceCommands';
import { db } from '../db';
import { fetchHealth } from '../health';
import { exportSetForDemo, loadSetAudio } from '../sets';
import { useOnline } from '../useOnline';
import type { SelectedWord } from '../voice/execute';
import { speak, stopSpeaking, type Voice } from '../voice/speak';

/** PRD Step 5 (analysis progress) and Step 7 (the report). */
export function SetPage() {
  const { id = '' } = useParams();
  const set = useLiveQuery(() => db.sets.get(id).then((s) => s ?? null), [id]);
  const laughs = useLiveQuery(() => db.laughs.where('setId').equals(id).sortBy('start'), [id]);
  const segments = useLiveQuery(() => db.segments.where('setId').equals(id).sortBy('start'), [id]);
  const jokes = useLiveQuery(() => db.jokes.where('setId').equals(id).sortBy('index'), [id]);
  const analysis = useLiveQuery(() => db.analyses.get(id), [id]);
  const demoMeta = useLiveQuery(() => db.meta.get('demo'));
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [steps, setSteps] = useState<PipelineSteps | null>(null);
  const [health, setHealth] = useState<Health | null>(null);
  const [time, setTime] = useState(0);
  const audio = useRef<HTMLAudioElement>(null);
  const online = useOnline();
  const [voice, setVoice] = useState<Voice | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const spoken = useRef(false);
  const [selectedWord, setSelectedWord] = useState<SelectedWord | null>(null);
  const [tappedJoke, setTappedJoke] = useState<number | undefined>();

  useEffect(() => void fetchHealth().then(setHealth), []);

  useEffect(() => {
    let url: string | null = null;
    let cancelled = false;
    void loadSetAudio(id).then((blob) => {
      if (cancelled) return;
      if (blob) setAudioUrl((url = URL.createObjectURL(blob)));
      else if (id === 'demo' && demoMeta?.audio) setAudioUrl(demoMeta.audio);
    });
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [id, demoMeta?.audio]);

  const start = () => {
    setSteps(initialSteps());
    void runPipeline(id, setSteps).catch((e: unknown) => console.error('Pipeline failed', e));
  };

  // After STOP (pending), or a reload mid-run (stale 'analysing'), run the pipeline automatically.
  // Offline, the set waits as 'pending' and runs on the 'online' event (PRD §8).
  const needsPipeline = !!set && !set.isDemo && (set.status === 'pending' || set.status === 'analysing');
  useEffect(() => {
    if (!needsPipeline) return;
    if (online) start();
    else void db.sets.update(id, { status: 'pending' });
  }, [id, needsPipeline, online]);

  const summary = useMemo(
    () =>
      set && laughs && jokes
        ? summarize({
            durationSec: analysis?.durationSec ?? set.durationSec,
            crowdSize: set.crowdSize,
            jokes,
            laughs,
            segments,
            frames: analysis?.frames,
            hopSec: analysis?.hopSec,
          })
        : null,
    [set, laughs, jokes, segments, analysis],
  );

  const debriefText = summary ? debriefFor(summary) : '';
  const sayDebrief = () => {
    if (!debriefText) return;
    audio.current?.pause();
    setSpeaking(true);
    void speak(debriefText)
      .then(setVoice)
      .finally(() => setSpeaking(false));
  };

  // PRD Step 6: speak the debrief as soon as the analysis that followed STOP finishes.
  useEffect(() => {
    if (steps && set?.status === 'ready' && debriefText && !spoken.current) {
      spoken.current = true;
      sayDebrief();
    }
  }, [steps, set?.status, debriefText]);
  useEffect(() => () => stopSpeaking(), []);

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

  const waitingOffline = set.status === 'pending' && !online && !steps;
  const running = !waitingOffline && (set.status === 'pending' || set.status === 'analysing');
  const untranscribed = segments?.filter((s) => s.status === 'untranscribed').length ?? 0;
  const seek = (t: number) => {
    if (!audio.current) return;
    audio.current.currentTime = t;
    void audio.current.play().catch(() => {});
  };
  const canSeek = audioUrl ? seek : undefined;
  const transcribed = segments?.some((s) => s.status !== 'skipped');
  const keyNow = !!health?.stt[health.sttDefault];

  return (
    <article className="flex flex-col gap-5 pb-10">
      <header>
        <h1 className="text-2xl font-bold">{[set.venue, set.area].filter(Boolean).join(', ') || 'Untitled set'}</h1>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted">
          {new Date(set.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
          {Number.isFinite(set.roomBaselineDb) && <RoomChip baseline={set.roomBaselineDb} />}
          {set.isDemo && demoMeta && <span className="rounded bg-haldi/15 px-2 py-0.5 text-xs font-medium text-haldi">{demoMeta.label}</span>}
          {summary?.lowConfidence && <LowConfidenceBadge />}
          <SetInfoEditor key={`${set.venue}|${set.area}|${set.crowdSize}`} set={set} />
        </div>
      </header>

      {waitingOffline && (
        <div role="status" className="rounded-xl border border-haldi/50 bg-haldi/10 p-4">
          <p className="font-semibold text-haldi">{S.processingWhenOnline}</p>
          <p className="mt-1 text-sm text-muted">{S.offlineSaved}</p>
        </div>
      )}

      {(running || steps) && steps && <PipelineProgress steps={steps} finished={!running} />}

      {set.status === 'error' && !running && (
        <div role="alert" className="rounded-xl border border-dead/50 bg-dead/10 p-4 text-sm">
          <p>Analysis failed. {steps?.laughs.note}</p>
          <button type="button" onClick={start} className="mt-2 rounded-lg bg-dead px-3 py-2 font-semibold text-white">
            Retry
          </button>
        </div>
      )}

      {!running && summary && <SummaryBar summary={summary} crowdSize={set.crowdSize} />}

      {!running && summary && (
        <section aria-label="Debrief" className="flex items-start gap-3 rounded-xl border border-line bg-panel p-4">
          <button
            type="button"
            onClick={speaking ? () => (stopSpeaking(), setSpeaking(false)) : sayDebrief}
            className="min-h-12 shrink-0 rounded-xl bg-haldi px-4 font-semibold text-ink"
          >
            {speaking ? S.stopSpeaking : S.replay}
          </button>
          <div className="text-sm">
            <p className="text-xs uppercase tracking-wide text-muted">
              Debrief{voice && voice !== 'none' && ` · ${voice === 'bodhan' ? 'Bodhan voice' : S.browserVoiceNote}`}
            </p>
            <p aria-live="polite">{debriefText}</p>
          </div>
        </section>
      )}

      {!running && segments && !transcribed && !set.isDemo && (
        <div className="rounded-xl border border-dashed border-line p-4 text-center text-muted">
          <p>{keyNow ? 'Transcript unavailable' : S.transcriptUnavailable}</p>
          {keyNow && set.status === 'ready' && (
            <button type="button" onClick={start} className="mt-2 rounded-lg bg-haldi px-3 py-2 font-semibold text-ink">
              {S.transcribeNow}
            </button>
          )}
        </div>
      )}
      {!running && untranscribed > 0 && keyNow && online && (
        <div role="status" className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-line p-3 text-sm">
          <span className="text-muted">{S.someUntranscribed(untranscribed)}</span>
          <button
            type="button"
            onClick={() => {
              setSteps(initialSteps());
              void retranscribe(id, setSteps).catch((e: unknown) => console.error('Pipeline failed', e));
            }}
            className="min-h-11 shrink-0 rounded-lg bg-haldi px-3 font-semibold text-ink"
          >
            {S.retryTranscribe}
          </button>
        </div>
      )}
      {segments && transcribed && (
        <Transcript
          segments={segments}
          currentTime={audioUrl ? time : undefined}
          onSeek={canSeek}
          deadZones={summary?.deadZones}
          selectedWord={selectedWord}
          onSelectWord={setSelectedWord}
        />
      )}

      {laughs && (analysis || set.isDemo) && (
        <LaughPlot
          durationSec={analysis?.durationSec ?? set.durationSec}
          peaks={analysis?.peaks ?? []}
          peaksPerSec={analysis?.peaksPerSec ?? 1}
          events={laughs}
          deadZones={summary?.deadZones}
          currentTime={audioUrl ? time : undefined}
          onSeek={canSeek}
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

      {!running && summary && jokes && (
        <section aria-label="Jokes" className="flex flex-col gap-3">
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            Jokes {summary.lowConfidence && <LowConfidenceBadge />}
          </h2>
          {jokes.length === 0 && <p className="text-muted">{S.noJokes}</p>}
          {jokes.map((j, i) => (
            <JokeCard
              key={j.id}
              joke={j}
              score={summary.scores[i]!}
              laughs={laughs?.filter((l) => j.laughIds.includes(l.id)) ?? []}
              lowConfidence={summary.lowConfidence}
              onPlay={() => {
                setTappedJoke(j.index);
                canSeek?.(Math.max(0, (laughs?.find((l) => l.id === j.laughIds[0])?.start ?? j.end) - 6));
              }}
            />
          ))}
        </section>
      )}

      {!running && jokes && (
        <VoiceCommands
          setId={id}
          jokes={jokes}
          currentJoke={jokes.find((j) => audioUrl && time > 0 && time >= j.start && time <= j.end)?.index ?? tappedJoke}
          selectedWord={selectedWord}
          onReplay={sayDebrief}
          onDone={() => setSelectedWord(null)}
        />
      )}

      {!set.isDemo && set.status === 'ready' && (
        <button type="button" onClick={() => void exportDemo(id)} className="self-start text-xs text-muted underline">
          Export for demo (consented sets only)
        </button>
      )}
    </article>
  );
}

/** Downloads <date>.thahaka.json for `npm run build:demo` (PRD §13). */
async function exportDemo(id: string) {
  const data = await exportSetForDemo(id);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }));
  a.download = `set-${new Date(data.set.createdAt).toISOString().slice(0, 10)}.thahaka.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
