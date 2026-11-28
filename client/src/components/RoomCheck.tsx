import { useEffect, useRef, useState } from 'react';
import { baselineDb, isNoisyRoom } from '@thahaka/shared/audio';
import { RECORDER, ROOM } from '@thahaka/shared/config';
import { S } from '@thahaka/shared/strings';
import { watchLevels } from '../audio/mic';
import { dbToUnit, LevelBar } from './LevelBar';

export function RoomChip({ baseline }: { baseline: number }) {
  const noisy = isNoisyRoom(baseline);
  return (
    <span
      className={`rounded-full border px-3 py-1 text-sm ${noisy ? 'border-dead/50 bg-dead/10 text-dead' : 'border-ok/50 bg-ok/10 text-ok'}`}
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

  return (
    <section className="flex flex-col items-center gap-6 py-8 text-center">
      <h1 className="text-xl font-semibold">{done ? 'Ready?' : S.roomChecking}</h1>
      <LevelBar value={level} label="Mic level" />
      <div aria-live="polite" className="min-h-8">
        {baseline !== null ? (
          <RoomChip baseline={baseline} />
        ) : skipped ? (
          <span className="text-sm text-muted">Baseline: first 10 s of the set</span>
        ) : (
          <span className="text-4xl font-bold tabular-nums text-muted">{secondsLeft}</span>
        )}
      </div>
      {done ? (
        <button
          type="button"
          onClick={() => onStart(baseline)}
          className="h-32 w-32 rounded-full bg-haldi text-2xl font-bold text-ink active:scale-95"
        >
          {S.start}
        </button>
      ) : (
        <button type="button" onClick={() => setSkipped(true)} className="px-6 py-3 text-muted underline">
          {S.skip}
        </button>
      )}
    </section>
  );
}
