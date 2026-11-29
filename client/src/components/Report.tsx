import { useState } from 'react';
import type { JokeScore, SetSummary } from '@thahaka/shared/metrics';
import { mmss, S } from '@thahaka/shared/strings';
import type { Joke, Laugh, Strength } from '@thahaka/shared/types';
import type { PipelineSteps, StepKey } from '../analysis/pipeline';

const STEP_LABEL: Record<StepKey, string> = { laughs: S.stepLaughs, transcribe: S.stepTranscribe, jokes: S.stepJokes };

/** PRD Step 5 progress screen: each step ticks independently. */
export function PipelineProgress({ steps, finished }: { steps: PipelineSteps; finished: boolean }) {
  return (
    <ol aria-live="polite" aria-label="Analysis progress" className="flex flex-col gap-2 rounded-xl border border-line bg-panel p-4">
      {(Object.keys(STEP_LABEL) as StepKey[]).map((k) => {
        const s = steps[k];
        const icon = { waiting: '○', running: '◌', done: '✓', skipped: '–', failed: '✗' }[s.state];
        const color = { waiting: 'text-muted', running: 'text-haldi', done: 'text-ok', skipped: 'text-muted', failed: 'text-dead' }[s.state];
        return (
          <li key={k} className="flex flex-col gap-1">
            <span className={`flex items-center gap-2 ${s.state === 'waiting' ? 'text-muted' : ''}`}>
              <span className={`w-4 text-center font-bold ${color} ${s.state === 'running' ? 'animate-pulse' : ''}`}>{icon}</span>
              {STEP_LABEL[k]}
              {s.state === 'running' && s.progress !== undefined && <span className="text-sm text-muted">{Math.round(s.progress * 100)}%</span>}
              {s.note && <span className="text-sm text-muted">({s.note})</span>}
            </span>
            {s.state === 'running' && s.progress !== undefined && (
              <div className="ml-6 h-1.5 rounded bg-line">
                <div className="h-1.5 rounded bg-haldi transition-[width]" style={{ width: `${s.progress * 100}%` }} />
              </div>
            )}
          </li>
        );
      })}
      <li className={`flex items-center gap-2 ${finished ? '' : 'text-muted'}`}>
        <span className={`w-4 text-center font-bold ${finished ? 'text-ok' : 'text-muted'}`}>{finished ? '✓' : '○'}</span>
        {S.stepDone}
      </li>
    </ol>
  );
}

export function LowConfidenceBadge() {
  return <span className="rounded bg-dead/15 px-2 py-0.5 text-xs font-medium text-dead">{S.lowConfidence}</span>;
}

/** PRD Step 7 summary bar. */
export function SummaryBar({ summary, crowdSize }: { summary: SetSummary; crowdSize?: number }) {
  const items: [string, string][] = [
    ['Duration', mmss(summary.durationSec)],
    ['Jokes', String(summary.jokeCount)],
    ['Laughs/min', summary.laughsPerMinute.toFixed(1)],
    ['Dead zones', String(summary.deadZones.length)],
    ['Crowd', crowdSize ? `${crowdSize} log` : '—'],
  ];
  return (
    <section aria-label="Summary" className="rounded-xl border border-line bg-panel p-4">
      <dl className="grid grid-cols-3 gap-3 text-sm sm:grid-cols-5">
        {items.map(([k, v]) => (
          <div key={k}>
            <dt className="text-xs text-muted">{k}</dt>
            <dd className={`text-lg font-semibold tabular-nums ${k === 'Dead zones' && summary.deadZones.length ? 'text-dead' : ''}`}>{v}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-sm">
        <span className="text-muted">Best joke: </span>
        {summary.best ? (
          <b>
            #{summary.best.index} {summary.best.title} · {summary.best.laughSec.toFixed(1)} s
          </b>
        ) : (
          '—'
        )}
      </p>
      {summary.lowConfidence && (
        <div className="mt-2">
          <LowConfidenceBadge />
        </div>
      )}
    </section>
  );
}

const STRENGTH_STYLE: Record<Strength, string> = {
  Chuckle: 'bg-line text-neutral-200',
  Laugh: 'bg-haldi/20 text-haldi',
  Big: 'bg-haldi text-ink',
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
        className="relative ml-1 inline-flex h-6 w-6 items-center justify-center rounded-full border border-line text-xs text-muted before:absolute before:-inset-3 before:content-['']"
      >
        ?
      </button>
      {open && (
        <span role="note" className="absolute left-0 top-6 z-10 block w-64 rounded-lg border border-line bg-ink p-3 text-xs leading-relaxed text-neutral-200 shadow-lg">
          <b className="mb-1 block">{S.badJokeOrBadRoom}</b>
          {S.roomRelativeHelp}
        </span>
      )}
    </span>
  );
}

/** PRD Step 7 joke card. Tap to play from the joke's punchline. */
export function JokeCard({
  joke,
  score,
  laughs,
  lowConfidence,
  onPlay,
}: {
  joke: Joke;
  score: JokeScore;
  laughs: Laugh[];
  lowConfidence: boolean;
  onPlay?: () => void;
}) {
  const uncertain = laughs.filter((l) => l.uncertain && l.confirmed === null).length;
  return (
    <article
      data-joke={joke.index}
      className={`rounded-xl border border-line bg-panel p-4 ${onPlay ? 'cursor-pointer hover:border-haldi/60' : ''}`}
      onClick={onPlay}
    >
      <header className="flex items-start justify-between gap-2">
        <h3 className="font-semibold">
          <span className="text-muted">#{joke.index}</span> {joke.title}
        </h3>
        <span className={`shrink-0 rounded px-2 py-0.5 text-xs font-bold ${STRENGTH_STYLE[score.strength]}`}>{S.strength[score.strength]}</span>
      </header>
      {joke.punchlineText && <p className="mt-2 text-sm text-neutral-300">“{joke.punchlineText}”</p>}
      <dl className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
        <div>
          <dt className="inline text-muted">Laugh </dt>
          <dd className="inline tabular-nums">{score.laughSec.toFixed(1)} s</dd>
        </div>
        <div>
          <dt className="inline text-muted">Score </dt>
          <dd className="inline tabular-nums">{score.score.toFixed(1)}</dd>
        </div>
        <div>
          <dt className="inline text-muted">Room-relative </dt>
          <dd className="inline tabular-nums">
            {score.roomRelative === null ? S.notApplicable : `${score.roomRelative.toFixed(2)}×`}
            <RoomRelativeHelp />
          </dd>
        </div>
      </dl>
      <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
        {lowConfidence && <LowConfidenceBadge />}
        {joke.isCrowdWork && <span className="rounded bg-line px-2 py-0.5">{S.crowdWork}</span>}
        {uncertain > 0 && (
          <span className="rounded border border-dashed border-haldi/60 px-2 py-0.5 text-haldi">
            {uncertain} {S.uncertainLaughs}
          </span>
        )}
        {joke.tags.map((t) => (
          <span key={t} className="rounded bg-ok/15 px-2 py-0.5 text-ok">
            #{t}
          </span>
        ))}
        <span className="text-muted">{mmss(joke.start)}–{mmss(joke.end)}</span>
      </div>
      {joke.notes.length > 0 && (
        <ul className="mt-2 list-disc pl-5 text-sm text-muted">
          {joke.notes.map((n, i) => (
            <li key={i}>{n}</li>
          ))}
        </ul>
      )}
    </article>
  );
}
