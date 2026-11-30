import { useState } from 'react';
import type { JokeScore, SetSummary } from '@thahaka/shared/metrics';
import { mmss, S } from '@thahaka/shared/strings';
import type { Joke, Laugh, Strength } from '@thahaka/shared/types';
import type { PipelineSteps, StepKey } from '../analysis/pipeline';

const stepLabel = (k: StepKey) => ({ laughs: S.stepLaughs, transcribe: S.stepTranscribe, jokes: S.stepJokes })[k];
const STEPS: StepKey[] = ['laughs', 'transcribe', 'jokes'];

/** PRD Step 5 progress: each step ticks independently. */
export function PipelineProgress({ steps, finished }: { steps: PipelineSteps; finished: boolean }) {
  return (
    <ol aria-live="polite" aria-label="Analysis progress" className="chunky flex flex-col gap-3 rounded-2xl bg-card p-4">
      {STEPS.map((k) => {
        const s = steps[k];
        const icon = { waiting: '○', running: '◌', done: '✓', skipped: '–', failed: '✗' }[s.state];
        const color = { waiting: 'text-muted', running: 'text-ink', done: 'text-ok', skipped: 'text-muted', failed: 'text-dead' }[s.state];
        return (
          <li key={k} className="flex flex-col gap-1.5">
            <span className={`flex items-center gap-2 font-medium ${s.state === 'waiting' ? 'text-muted' : ''}`}>
              <span className={`w-5 text-center font-bold ${color} ${s.state === 'running' ? 'animate-pulse' : ''}`}>{icon}</span>
              {stepLabel(k)}
              {s.state === 'running' && s.progress !== undefined && <span className="label-mono text-muted">{Math.round(s.progress * 100)}%</span>}
              {s.note && <span className="text-sm text-muted">({s.note})</span>}
            </span>
            {s.state === 'running' && s.progress !== undefined && (
              <div className="ml-7 h-1.5 overflow-hidden rounded-full bg-ink/[0.07]">
                <div className="h-full bg-haldi transition-[width]" style={{ width: `${s.progress * 100}%` }} />
              </div>
            )}
          </li>
        );
      })}
      <li className={`flex items-center gap-2 font-medium ${finished ? '' : 'text-muted'}`}>
        <span className={`w-5 text-center font-bold ${finished ? 'text-ok' : 'text-muted'}`}>{finished ? '✓' : '○'}</span>
        {S.stepDone}
      </li>
    </ol>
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
      className={`rounded-2xl border bg-card p-4 transition-[border-color,box-shadow] ${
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
