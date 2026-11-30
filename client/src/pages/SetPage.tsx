import { useEffect, useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Link, useParams } from 'react-router';
import { debriefFor } from '@thahaka/shared/debrief';
import { summarize } from '@thahaka/shared/metrics';
import { S } from '@thahaka/shared/strings';
import type { Health } from '@thahaka/shared/types';
import { initialSteps, retranscribe, runPipeline, type PipelineSteps } from '../analysis/pipeline';
import { PLAYBACK } from '@thahaka/shared/config';
import { fixDuration } from '../audio/fixDuration';
import { SetWaveform } from '../components/SetWaveform';
import { LiveWaveform } from '../components/Waveforms';
import { JokeCard, PipelineProgress, ReportSkeleton, SummaryBar } from '../components/Report';
import { Reveal } from '../components/Reveal';
import { RoomChip } from '../components/RoomCheck';
import { SetInfoEditor } from '../components/SetInfoEditor';
import { Transcript } from '../components/Transcript';
import { VoiceCommands } from '../components/VoiceCommands';
import { db, type DemoMeta } from '../db';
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
    void loadSetAudio(id)
      // The demo plays from a blob too: hosts that ignore Range requests (Cloudflare assets) leave a URL unseekable.
      .then((blob) => blob ?? (id === 'demo' && demoMeta?.audio ? fetch(demoMeta.audio).then((r) => (r.ok ? r.blob() : null)) : null))
      .then((blob) => {
        if (!cancelled && blob) setAudioUrl((url = URL.createObjectURL(blob)));
      })
      .catch(() => {});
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
        <Link to="/" className="mt-4 inline-block font-bold underline">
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
  const playingJoke = jokes?.find((j) => audioUrl && time > 0 && time >= j.start && time <= j.end)?.index;
  const currentJoke = playingJoke ?? tappedJoke;
  const maxLaughSec = Math.max(0, ...(summary?.scores.map((x) => x.laughSec) ?? [0]));
  const pickJoke = (index: number) => {
    const j = jokes?.find((x) => x.index === index);
    if (!j) return;
    setTappedJoke(index);
    const firstLaugh = laughs?.find((l) => l.id === j.laughIds[0])?.start ?? j.end;
    canSeek?.(Math.max(0, j.start, firstLaugh - PLAYBACK.leadInSec));
    document.querySelector(`[data-joke="${index}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  return (
    <article className="flex flex-col gap-6 pb-4">
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold leading-tight tracking-tight">{[set.venue, set.area].filter(Boolean).join(', ') || S.untitledSet}</h1>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="label-mono text-muted">{new Date(set.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</span>
          {Number.isFinite(set.roomBaselineDb) && <RoomChip baseline={set.roomBaselineDb} />}
          {set.isDemo && demoMeta && <span className="rounded-md bg-ink/[0.06] px-2 py-0.5 text-xs font-medium">{linkedLabel(demoMeta)}</span>}
          <SetInfoEditor key={`${set.venue}|${set.area}|${set.crowdSize}`} set={set} />
        </div>
      </header>

      {waitingOffline && (
        <div role="status" className="chunky rounded-2xl bg-card p-4">
          <p className="font-bold">{S.processingWhenOnline}</p>
          <p className="mt-1 text-sm">{S.offlineSaved}</p>
        </div>
      )}

      {(running || steps) && steps && <PipelineProgress steps={steps} finished={!running} />}
      {running && <ReportSkeleton />}

      {set.status === 'error' && !running && (
        <div role="alert" className="chunky rounded-2xl bg-card p-4 text-sm">
          <p className="font-bold text-dead">
            {S.analysisFailed} {steps?.laughs.note}
          </p>
          <button type="button" onClick={start} className="mt-2 min-h-11 rounded-xl bg-ink px-4 font-bold text-paper">
            {S.retry}
          </button>
        </div>
      )}

      {!running && summary && (
        <Reveal>
          <SummaryBar summary={summary} crowdSize={set.crowdSize} />
        </Reveal>
      )}

      {!running && summary && (
        <Reveal delay={80}>
        <section aria-label={S.debrief} className="flex flex-col gap-2">
          <button
            type="button"
            onClick={speaking ? () => (stopSpeaking(), setSpeaking(false)) : sayDebrief}
            className="lift flex min-h-12 items-center gap-3 self-start rounded-full bg-ink px-5 text-left font-semibold text-paper"
          >
            <span>{speaking ? S.stopSpeaking : S.replay}</span>
            {speaking && (
              <span className="flex h-5 w-10 text-haldi" aria-hidden="true">
                <LiveWaveform active speaking bars={6} />
              </span>
            )}
            {voice && voice !== 'none' && <span className="text-xs font-normal text-paper/70">{voice === 'bodhan' ? S.bodhanVoiceNote : S.browserVoiceNote}</span>}
          </button>
          <p aria-live="polite" className="px-1 text-sm text-ink/80">
            {debriefText}
          </p>
        </section>
        </Reveal>
      )}

      {!running && laughs && jokes && summary && (
        <Reveal>
        <SetWaveform
          durationSec={analysis?.durationSec ?? set.durationSec}
          laughs={laughs}
          jokes={jokes}
          deadZones={summary.deadZones}
          speech={segments}
          peaks={analysis?.peaks}
          peaksPerSec={analysis?.peaksPerSec}
          currentTime={audioUrl ? time : undefined}
          selected={currentJoke}
          onPick={pickJoke}
          onSeek={canSeek}
        />
        </Reveal>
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
        <section aria-label={S.jokes} className="flex flex-col gap-4">
          <h2 className="text-sm font-bold">{S.jokes}</h2>
          {jokes.length === 0 && <p className="text-muted">{S.noJokes}</p>}
          {jokes.map((j, i) => (
            <Reveal key={j.id} delay={Math.min(i, 4) * 60}>
            <JokeCard
              key={j.id}
              joke={j}
              score={summary.scores[i]!}
              laughs={laughs?.filter((l) => j.laughIds.includes(l.id)) ?? []}
              lowConfidence={summary.lowConfidence}
              maxLaughSec={maxLaughSec}
              selected={currentJoke === j.index}
              onPlay={() => pickJoke(j.index)}
            />
            </Reveal>
          ))}
        </section>
      )}

      {!running && segments && !transcribed && !set.isDemo && (
        <div className="rounded-2xl border border-dashed border-line p-4 text-center text-muted">
          <p>{keyNow ? S.transcriptFailed : S.transcriptUnavailable}</p>
          {keyNow && set.status === 'ready' && (
            <button type="button" onClick={start} className="mt-2 min-h-11 rounded-xl bg-ink px-4 font-bold text-paper">
              {S.transcribeNow}
            </button>
          )}
        </div>
      )}
      {!running && untranscribed > 0 && keyNow && online && (
        <div role="status" className="flex items-center justify-between gap-3 rounded-2xl border border-dashed border-line p-3 text-sm">
          <span className="text-muted">{S.someUntranscribed(untranscribed)}</span>
          <button
            type="button"
            onClick={() => {
              setSteps(initialSteps());
              void retranscribe(id, setSteps).catch((e: unknown) => console.error('Pipeline failed', e));
            }}
            className="min-h-11 shrink-0 rounded-xl bg-ink px-3 font-bold text-paper"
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

      {!set.isDemo && set.status === 'ready' && (
        <button type="button" onClick={() => void exportDemo(id)} className="self-start text-xs text-muted underline">
          {S.exportDemo}
        </button>
      )}

      {!running && jokes && (
        <VoiceCommands
          setId={id}
          jokes={jokes}
          currentJoke={currentJoke}
          selectedWord={selectedWord}
          onReplay={sayDebrief}
          onDone={() => setSelectedWord(null)}
        />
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

/** The demo credit, with its linked part (e.g. the performer's name) as a link. */
function linkedLabel(m: DemoMeta) {
  const at = m.labelLink ? m.label.indexOf(m.labelLink.text) : -1;
  if (!m.labelLink || at < 0) return m.label;
  return (
    <>
      {m.label.slice(0, at)}
      <a href={m.labelLink.url} target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-2 hover:text-ink">
        {m.labelLink.text}
      </a>
      {m.label.slice(at + m.labelLink.text.length)}
    </>
  );
}
