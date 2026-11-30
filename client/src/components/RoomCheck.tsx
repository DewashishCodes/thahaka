import { useEffect, useRef, useState } from 'react';
import { baselineDb, isNoisyRoom } from '@thahaka/shared/audio';
import { RECORDER, ROOM } from '@thahaka/shared/config';
import { S } from '@thahaka/shared/strings';
import { watchLevels } from '../audio/mic';
import { dbToUnit, LevelBar } from './LevelBar';
import { LiveWaveform } from './Waveforms';

export function RoomChip({ baseline }: { baseline: number }) {
  const noisy = isNoisyRoom(baseline);
  return (
    <span
      className={`rounded-full border px-3 py-1 text-xs font-medium ${noisy ? 'border-dead/40 text-dead' : 'border-line'}`}
    >
      {noisy ? S.roomNoisy : S.roomOk} · {baseline.toFixed(0)} dBFS
    </span>
  );
}

/**
 * PRD §6 Step 3: measures the room for ROOM.checkSec, then offers START.
 * onStart gets the baseline, or null if skipped (the recording's first 10 s are used instead).
 */
export function RoomCheck({ stream, onStart }: { stream: MediaStream; onStart: (baseline: number | null) => void }) {
  const [level, setLevel] = useState(0);
  const [ticks, setTicks] = useState(0);
  const [baseline, setBaseline] = useState<number | null>(null);
  const [skipped, setSkipped] = useState(false);
  const frames = useRef<number[]>([]);
  const ticksNeeded = (ROOM.checkSec * 1000) / RECORDER.levelIntervalMs;
  const done = baseline !== null || skipped;

  useEffect(() => {
    return watchLevels(stream, ({ db }) => {
      setLevel(dbToUnit(db));
      if (frames.current.length < ticksNeeded) {
        frames.current.push(db);
        setTicks(frames.current.length);
        if (frames.current.length === ticksNeeded) setBaseline(baselineDb(frames.current));
      }
    });
  }, [stream, ticksNeeded]);

  const secondsLeft = Math.ceil(((ticksNeeded - ticks) * RECORDER.levelIntervalMs) / 1000);

  const progress = done ? 1 : ticks / ticksNeeded;
  const R = 86;
  const C = 2 * Math.PI * R;

  return (
    <section className="hb-rise flex flex-col items-center gap-6 py-6 text-center">
      <h1 className="text-2xl font-bold tracking-tight">{done ? S.ready : S.roomChecking}</h1>
      <div className="relative flex h-52 w-52 items-center justify-center">
        <svg viewBox="0 0 200 200" className="absolute inset-0 -rotate-90" aria-hidden="true">
          <circle cx="100" cy="100" r={R} fill="none" className="stroke-ink/[0.07]" strokeWidth="6" />
          <circle
            cx="100"
            cy="100"
            r={R}
            fill="none"
            className={done ? 'stroke-ok' : 'stroke-ink'}
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={C}
            strokeDashoffset={C * (1 - progress)}
            style={{ transition: 'stroke-dashoffset 0.15s linear' }}
          />
        </svg>
        <div className="flex flex-col items-center gap-2">
          <span className="h-12 w-32 text-ink">
            <LiveWaveform stream={stream} active bars={14} />
          </span>
          <div aria-live="polite" className="min-h-8">
            {baseline !== null ? (
              <RoomChip baseline={baseline} />
            ) : skipped ? (
              <span className="text-xs text-muted">{S.baselineSkipped}</span>
            ) : (
              <span className="text-3xl font-bold tabular-nums">{secondsLeft}</span>
            )}
          </div>
        </div>
      </div>
      <span className="sr-only">
        <LevelBar value={level} label={S.micLevel} />
      </span>
      {done ? (
        <button
          type="button"
          onClick={() => onStart(baseline)}
          className="lift relative h-28 w-28 rounded-full bg-ink text-xl font-bold text-paper"
        >
          <span className="absolute inset-0 animate-ping rounded-full bg-ink/20" aria-hidden="true" />
          <span className="relative">{S.start}</span>
        </button>
      ) : (
        <button type="button" onClick={() => setSkipped(true)} className="min-h-11 px-6 font-semibold text-muted underline hover:text-ink">
          {S.skip}
        </button>
      )}
    </section>
  );
}

