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
              <div className="ml-7 h-2.5 overflow-hidden rounded-full border-2 border-ink bg-paper">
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
  return <span className="label-mono rounded-md border-2 border-dead px-2 py-0.5 text-dead">{S.lowConfidence}</span>;
}

/** PRD Step 7 summary: the three numbers that matter, big and bold. */
export function SummaryBar({ summary, crowdSize }: { summary: SetSummary; crowdSize?: number }) {
  const dz = summary.deadZones.length;
  return (
    <section aria-label="Summary" className="flex flex-col gap-3">
      <div className="grid grid-cols-3 gap-2">
        <div className="chunky rounded-2xl bg-haldi px-3 py-2.5">
          <div className="text-4xl font-bold leading-none tracking-tight tabular-nums">{summary.laughsPerMinute.toFixed(1)}</div>
          <div className="label-mono mt-1">{S.laughsPerMin}</div>
        </div>
        <div className="chunky rounded-2xl bg-card px-3 py-2.5">
          <div className="text-4xl font-bold leading-none tabular-nums">{summary.jokeCount}</div>
          <div className="label-mono mt-1">{S.jokes}</div>
        </div>
        <div className={`chunky rounded-2xl px-3 py-2.5 ${dz ? 'bg-tomato text-white' : 'bg-card'}`}>
          <div className="text-4xl font-bold leading-none tabular-nums">{dz}</div>
          <div className="label-mono mt-1">{S.deadZones}</div>
        </div>
      </div>
      <p className="text-sm">
        <span className="label-mono text-muted">{S.duration} </span>
        <b className="tabular-nums">{mmss(summary.durationSec)}</b>
        <span className="label-mono ml-3 text-muted">{S.crowd} </span>
        <b>{crowdSize ? S.people(crowdSize) : '—'}</b>
        {summary.best && (
          <>
            <span className="label-mono ml-3 text-muted">{S.bestJoke} </span>
            <b>
              #{summary.best.index} {summary.best.title}
            </b>
          </>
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

const STAMP: Record<Strength, string> = {
  Chuckle: 'bg-card',
  Laugh: 'bg-card',
  Big: 'bg-haldi',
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
        className="relative ml-1 inline-flex h-6 w-6 items-center justify-center rounded-full border-2 border-ink text-xs font-bold before:absolute before:-inset-3 before:content-['']"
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
      className={`relative rounded-2xl border-2 border-ink p-4 transition-[box-shadow,transform] ${
        selected ? 'bg-card shadow-[6px_6px_0_var(--color-ink)]' : 'bg-card/70 shadow-[3px_3px_0_var(--color-ink)]'
      } ${onPlay ? 'cursor-pointer active:translate-x-0.5 active:translate-y-0.5' : ''}`}
      onClick={onPlay}
    >
      <span
        key={selected ? 'on' : 'off'}
        className={`${selected ? 'hb-stamp' : ''} absolute -top-3 right-3 rounded-lg border-2 border-ink px-2.5 py-0.5 text-sm font-bold ${STAMP[score.strength]}`}
      >
        {S.strength[score.strength]}
      </span>
      <header className="flex items-center gap-3">
        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-ink text-sm font-bold ${selected ? 'bg-haldi' : 'bg-ink text-paper'}`}>
          {joke.index}
        </span>
        <h3 className="text-lg font-bold leading-tight tracking-tight">{joke.title}</h3>
      </header>
      {joke.punchlineText && <p className="mt-2 text-sm text-ink/80">“{joke.punchlineText}”</p>}
      <div className="mt-3 flex items-center gap-3">
        <span className="h-3 flex-1 overflow-hidden rounded-full bg-ink/10">
          <span className={`hb-fill block h-full rounded-full ${score.strength === 'Big' ? 'bg-haldi' : 'bg-ink'}`} style={{ width: `${fill}%` }} />
        </span>
        <span className="label-mono w-12 text-right tabular-nums">{score.laughSec.toFixed(1)} s</span>
      </div>
      <dl className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm">
        <div>
          <dt className="inline text-muted">{S.score} </dt>
          <dd className="inline font-bold tabular-nums">{score.score.toFixed(1)}</dd>
        </div>
        <div>
          <dt className="inline text-muted">{S.roomRelative} </dt>
          <dd className="inline font-bold tabular-nums">
            {score.roomRelative === null ? S.notApplicable : `${score.roomRelative.toFixed(2)}×`}
            <RoomRelativeHelp />
          </dd>
        </div>
      </dl>
      <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
        {lowConfidence && <LowConfidenceBadge />}
        {joke.isCrowdWork && <span className="label-mono rounded-md bg-ink/10 px-2 py-0.5">{S.crowdWork}</span>}
        {uncertain > 0 && (
          <span className="label-mono rounded-md border-2 border-dashed border-ink/50 px-2 py-0.5">
            {uncertain} {S.uncertainLaughs}
          </span>
        )}
        {joke.tags.map((t) => (
          <span key={t} className="rounded-md bg-ink px-2 py-0.5 font-bold text-haldi">
            #{t}
          </span>
        ))}
        <span className="label-mono text-muted">
          {mmss(joke.start)}–{mmss(joke.end)}
        </span>
      </div>
      {joke.notes.length > 0 && (
        <ul className="mt-2 list-disc pl-5 text-sm text-ink/80">
          {joke.notes.map((n, i) => (
            <li key={i}>{n}</li>
          ))}
        </ul>
      )}
    </article>
  );
}
