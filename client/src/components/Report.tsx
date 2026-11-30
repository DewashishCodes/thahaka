import { useState } from 'react';
import type { JokeScore, SetSummary } from '@thahaka/shared/metrics';
import { mmss, S } from '@thahaka/shared/strings';
import type { Joke, Laugh, Strength } from '@thahaka/shared/types';
import type { PipelineSteps, StepKey } from '../analysis/pipeline';

const stepLabel = (k: StepKey) => ({ laughs: S.stepLaughs, transcribe: S.stepTranscribe, jokes: S.stepJokes })[k];
const STEPS: StepKey[] = ['laughs', 'transcribe', 'jokes'];

const LOADER_PATH = 'M0 30 H40 L48 22 L56 40 L64 6 L72 52 L80 30 H120 L126 24 L132 36 L138 30 H180 L188 10 L196 50 L204 18 L212 42 L220 30 H260';

/** PRD Step 5 progress: a heartbeat that keeps drawing while each step ticks independently. */
export function PipelineProgress({ steps, finished }: { steps: PipelineSteps; finished: boolean }) {
  const doneCount = STEPS.filter((k) => ['done', 'skipped', 'failed'].includes(steps[k].state)).length;
  const overall = finished ? 1 : (doneCount + (STEPS.map((k) => steps[k]).find((x) => x.state === 'running')?.progress ?? 0)) / STEPS.length;
  return (
    <section aria-live="polite" aria-label="Analysis progress" className="chunky hb-rise overflow-hidden rounded-2xl bg-card">
      {!finished && (
        <svg viewBox="0 0 260 60" className="h-16 w-full bg-ink/[0.03]" preserveAspectRatio="none" aria-hidden="true">
          <path d={LOADER_PATH} pathLength={1} fill="none" className="hb-loop stroke-ink" strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
        </svg>
      )}
      <div className="h-1 bg-ink/[0.06]">
        <div className="h-full bg-haldi transition-[width] duration-500" style={{ width: `${overall * 100}%` }} />
      </div>
      <ol className="flex flex-col gap-3 p-4">
        {STEPS.map((k) => {
          const s = steps[k];
          return (
            <li key={k} className="flex flex-col gap-1.5">
              <span className={`flex items-center gap-3 font-medium ${s.state === 'waiting' ? 'text-muted' : ''}`}>
                <StepIcon state={s.state} />
                {stepLabel(k)}
                {s.state === 'running' && s.progress !== undefined && <span className="text-xs text-muted tabular-nums">{Math.round(s.progress * 100)}%</span>}
                {s.note && <span className="text-sm text-muted">({s.note})</span>}
              </span>
              {s.state === 'running' && s.progress !== undefined && (
                <div className="ml-8 h-1.5 overflow-hidden rounded-full bg-ink/[0.07]">
                  <div className="h-full rounded-full bg-ink transition-[width] duration-300" style={{ width: `${s.progress * 100}%` }} />
                </div>
              )}
            </li>
          );
        })}
        <li className={`flex items-center gap-3 font-medium ${finished ? '' : 'text-muted'}`}>
          <StepIcon state={finished ? 'done' : 'waiting'} />
          {S.stepDone}
        </li>
      </ol>
    </section>
  );
}

function StepIcon({ state }: { state: PipelineSteps[StepKey]['state'] }) {
  if (state === 'running') return <span className="h-5 w-5 animate-spin rounded-full border-2 border-ink/15 border-t-ink" aria-hidden="true" />;
  const map = { waiting: ['○', 'text-muted'], done: ['✓', 'bg-ok text-white'], skipped: ['–', 'bg-ink/10 text-muted'], failed: ['✗', 'bg-dead text-white'] } as const;
  const [icon, tone] = map[state];
  return (
    <span className={`hb-pin-static flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold ${tone}`} aria-hidden="true">
      {icon}
    </span>
  );
}

/** Placeholder blocks shaped like the report, shown while the analysis runs. */
export function ReportSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-4">
      <div className="skeleton h-24" />
      <div className="skeleton h-12 w-1/2" />
      <div className="skeleton h-40" />
      <div className="skeleton h-28" />
      <div className="skeleton h-28" />
    </div>
  );
}

export function LowConfidenceBadge() {
  return <span className="rounded-md bg-dead/[0.07] px-2 py-0.5 text-xs font-medium text-dead">{S.lowConfidence}</span>;
}

/** PRD Step 7 summary: three numbers in one quiet row, details underneath. */
export function SummaryBar({ summary, crowdSize }: { summary: SetSummary; crowdSize?: number }) {
  const dz = summary.deadZones.length;
  const stat = (value: string, label: string, tone = '') => (
    <div className="flex-1 px-4 py-3">
      <div className={`text-3xl font-bold leading-none tracking-tight tabular-nums ${tone}`}>{value}</div>
      <div className="label-mono mt-1.5 text-muted">{label}</div>
    </div>
  );
  return (
    <section aria-label="Summary" className="flex flex-col gap-3">
      <div className="chunky flex divide-x divide-line rounded-2xl bg-card">
        {stat(summary.laughsPerMinute.toFixed(1), S.laughsPerMin)}
        {stat(String(summary.jokeCount), S.jokes)}
        {stat(String(dz), S.deadZones, dz ? 'text-dead' : '')}
      </div>
      <p className="flex flex-wrap gap-x-4 gap-y-1 px-1 text-sm text-muted">
        <span>
          {S.duration} <span className="text-ink tabular-nums">{mmss(summary.durationSec)}</span>
        </span>
        <span>
          {S.crowd} <span className="text-ink">{crowdSize ? S.people(crowdSize) : '—'}</span>
        </span>
        {summary.best && (
          <span>
            {S.bestJoke} <span className="text-ink">#{summary.best.index} {summary.best.title}</span>
          </span>
        )}
      </p>
      {summary.lowConfidence && (
        <div>
          <LowConfidenceBadge />
        </div>
      )}
    </section>
  );
}

const STRENGTH_TONE: Record<Strength, string> = {
  Chuckle: 'text-muted',
  Laugh: 'text-ink',
  Big: 'bg-haldi text-ink px-2 rounded-md',
};

/** "Bad joke or bad room?" explainer next to the room-relative score. */
export function RoomRelativeHelp() {
  const [open, setOpen] = useState(false);
  return (
    <span className="relative inline-block">
      <button
        type="button"
        aria-expanded={open}
        aria-label={S.badJokeOrBadRoom}
        onClick={(e) => {
          e.stopPropagation();
          setOpen(!open);
        }}
        className="relative ml-1 inline-flex h-5 w-5 items-center justify-center rounded-full border border-line text-[10px] text-muted before:absolute before:-inset-3 before:content-['']"
      >
        ?
      </button>
      {open && (
        <span role="note" className="chunky absolute left-0 top-8 z-10 block w-64 rounded-xl bg-card p-3 text-xs leading-relaxed">
          <b className="mb-1 block">{S.badJokeOrBadRoom}</b>
          {S.roomRelativeHelp}
        </span>
      )}
    </span>
  );
}

/** PRD Step 7 joke card. The laugh bar fills to this joke's share of the night's biggest laugh. Tap to play. */
export function JokeCard({
  joke,
  score,
  laughs,
  lowConfidence,
  maxLaughSec,
  selected = false,
  onPlay,
}: {
  joke: Joke;
  score: JokeScore;
  laughs: Laugh[];
  lowConfidence: boolean;
  maxLaughSec: number;
  selected?: boolean;
  onPlay?: () => void;
}) {
  const uncertain = laughs.filter((l) => l.uncertain && l.confirmed === null).length;
  const fill = maxLaughSec > 0 ? Math.max(4, (score.laughSec / maxLaughSec) * 100) : 0;
  return (
    <article
      data-joke={joke.index}
      className={`lift rounded-2xl border bg-card p-4 ${
        selected ? 'border-ink/60 shadow-[0_8px_24px_-16px_rgb(20_20_20/0.35)]' : 'border-line'
      } ${onPlay ? 'cursor-pointer' : ''}`}
      onClick={onPlay}
    >
      <header className="flex items-center gap-3">
        <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${selected ? 'bg-haldi text-ink' : 'bg-ink/[0.07] text-ink'}`}>
          {joke.index}
        </span>
        <h3 className="flex-1 font-bold leading-tight tracking-tight">{joke.title}</h3>
        <span className={`text-sm font-medium ${STRENGTH_TONE[score.strength]}`}>{S.strength[score.strength]}</span>
      </header>
      {joke.punchlineText && <p className="mt-2 text-sm leading-relaxed text-ink/75">“{joke.punchlineText}”</p>}
      <div className="mt-3 flex items-center gap-3">
        <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink/[0.07]">
          <span className={`hb-fill block h-full rounded-full ${score.strength === 'Big' ? 'bg-haldi' : 'bg-ink/70'}`} style={{ width: `${fill}%` }} />
        </span>
        <span className="w-12 text-right text-xs text-muted tabular-nums">{score.laughSec.toFixed(1)} s</span>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
        <span>
          {S.score} <span className="text-ink tabular-nums">{score.score.toFixed(1)}</span>
        </span>
        <span className="inline-flex items-center">
          {S.roomRelative} <span className="ml-1 text-ink tabular-nums">{score.roomRelative === null ? S.notApplicable : `${score.roomRelative.toFixed(2)}×`}</span>
          <RoomRelativeHelp />
        </span>
        <span className="tabular-nums">
          {mmss(joke.start)}–{mmss(joke.end)}
        </span>
      </div>
      {(lowConfidence || joke.isCrowdWork || uncertain > 0 || joke.tags.length > 0) && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
          {lowConfidence && <LowConfidenceBadge />}
          {joke.isCrowdWork && <span className="rounded-md bg-ink/[0.06] px-2 py-0.5">{S.crowdWork}</span>}
          {uncertain > 0 && (
            <span className="rounded-md border border-dashed border-line px-2 py-0.5 text-muted">
              {uncertain} {S.uncertainLaughs}
            </span>
          )}
          {joke.tags.map((t) => (
            <span key={t} className="rounded-md bg-ink/[0.06] px-2 py-0.5 font-medium">
              #{t}
            </span>
          ))}
        </div>
      )}
      {joke.notes.length > 0 && (
        <ul className="mt-2 list-disc pl-5 text-sm text-ink/75">
          {joke.notes.map((n, i) => (
            <li key={i}>{n}</li>
          ))}
        </ul>
      )}
    </article>
  );
}
