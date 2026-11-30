import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { LevelTracker, type LevelStatus } from '@thahaka/shared/audio';
import { RECORDER } from '@thahaka/shared/config';
import { mmss, S } from '@thahaka/shared/strings';
import { beep, closeMic, micErrorKind, openMic, watchLevels, type MicError } from '../audio/mic';
import { startChunkRecorder, type ChunkRecorder } from '../audio/recorder';
import { holdWakeLock } from '../audio/wakeLock';
import { LevelBar } from '../components/LevelBar';
import { MicHelp } from '../components/MicHelp';
import { RoomCheck } from '../components/RoomCheck';
import { db } from '../db';
import { createSet, finishSet } from '../sets';
import { clearSetup, loadSetup } from '../voice/setupDraft';

type Phase =
  | { k: 'opening' }
  | { k: 'error'; kind: MicError }
  | { k: 'check' }
  | { k: 'countdown'; n: number }
  | { k: 'recording' }
  | { k: 'saving' };

interface Session {
  id: string;
  recorder: ChunkRecorder;
  tracker: LevelTracker;
  stopLevels: () => void;
  releaseWakeLock: () => void;
  baselineSaved: boolean;
}

export function Record() {
  const navigate = useNavigate();
  const [phase, setPhase] = useState<Phase>({ k: 'opening' });
  const [status, setStatus] = useState<LevelStatus | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const stream = useRef<MediaStream | null>(null);
  const session = useRef<Session | null>(null);
  const timers = useRef<number[]>([]);
  const stopping = useRef(false);

  /** Stops recording and saves the set. Safe to call twice. */
  const finish = useCallback(async () => {
    const s = session.current;
    if (!s || stopping.current) return null;
    stopping.current = true;
    s.stopLevels();
    s.releaseWakeLock();
    const durationSec = await s.recorder.stop();
    await finishSet(s.id, durationSec, s.tracker.baseline);
    closeMic(stream.current);
    return s.id;
  }, []);

  useEffect(() => {
    let cancelled = false;
    openMic()
      .then((s) => {
        if (cancelled) return closeMic(s);
        stream.current = s;
        setPhase({ k: 'check' });
      })
      .catch((err) => !cancelled && setPhase({ k: 'error', kind: micErrorKind(err) }));
    return () => {
      cancelled = true;
      timers.current.forEach(clearTimeout);
      // Leaving the page mid-set (in-app navigation) still saves it.
      if (session.current) void finish();
      else closeMic(stream.current);
    };
  }, [finish]);

  const beginRecording = async (baseline: number | null) => {
    const mic = stream.current!;
    const id = await createSet(baseline, loadSetup());
    clearSetup();
    const recorder = startChunkRecorder(mic, id);
    const tracker = new LevelTracker(baseline);
    const s: Session = {
      id,
      recorder,
      tracker,
      stopLevels: () => {},
      releaseWakeLock: holdWakeLock(),
      baselineSaved: baseline !== null,
    };
    s.stopLevels = watchLevels(mic, (l) => {
      const t = recorder.elapsed();
      const st = tracker.push({ t, ...l });
      setStatus(st);
      setElapsed(t);
      if (!s.baselineSaved && tracker.finalBaseline !== null) {
        s.baselineSaved = true;
        void db.sets.update(id, { roomBaselineDb: tracker.finalBaseline });
      }
      // PRD §6 Step 4: 90 s with no speech-level audio ends the set.
      if (st.autoStop) void onStop();
    });
    session.current = s;
    setPhase({ k: 'recording' });
  };

  const onStart = (baseline: number | null) => {
    const n = RECORDER.countdownSec;
    for (let i = 0; i <= n; i++) {
      timers.current.push(
        window.setTimeout(() => {
          if (i < n) {
            setPhase({ k: 'countdown', n: n - i });
            beep(880, 150);
          } else {
            beep(1320, 350);
            void beginRecording(baseline);
          }
        }, i * 1000),
      );
    }
  };

  const onStop = async () => {
    if (stopping.current) return;
    setPhase({ k: 'saving' });
    const id = await finish();
    if (id) navigate(`/set/${id}`, { replace: true });
  };

  switch (phase.k) {
    case 'opening':
      return <p className="py-12 text-center text-muted">{S.micOpening}</p>;
    case 'error':
      return <MicHelp kind={phase.kind} />;
    case 'check':
      return <RoomCheck stream={stream.current!} onStart={onStart} />;
    case 'countdown':
      return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black">
          <span className="text-9xl font-bold text-haldi" aria-live="assertive">
            {phase.n}
          </span>
        </div>
      );
    case 'recording':
    case 'saving':
      return (
        // Dimmed full-screen view: the phone sits on a stool facing the room.
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-10 bg-black px-6 text-neutral-500">
          <div className="absolute inset-x-4 top-4 flex flex-col gap-2" aria-live="assertive">
            {status?.tooFar && <Banner>{S.phoneTooFar}</Banner>}
            {status?.clipping && <Banner>{S.tooLoud}</Banner>}
          </div>
          <span className="flex items-center gap-2 text-sm uppercase tracking-widest">
            <span className="h-2 w-2 animate-pulse rounded-full bg-dead" /> {S.recording}
          </span>
          <span className="text-7xl font-light tabular-nums" aria-label="Elapsed time">
            {mmss(elapsed)}
          </span>
          <div className="w-full max-w-sm">
            <LevelBar value={status?.meter ?? 0} label={S.laughMeter} className="opacity-70" />
            <p className="mt-2 text-center text-xs">{S.laughMeter}</p>
          </div>
          <button
            type="button"
            onClick={onStop}
            disabled={phase.k === 'saving'}
            className="h-28 w-28 rounded-full bg-dead text-xl font-bold text-white active:scale-95 disabled:opacity-50"
          >
            {phase.k === 'saving' ? '…' : S.stop}
          </button>
          {phase.k === 'saving' && <p aria-live="polite">{S.saving}</p>}
        </div>
      );
  }
}

function Banner({ children }: { children: string }) {
  return <p className="rounded-lg bg-haldi px-4 py-3 text-center font-semibold text-ink">{children}</p>;
}
