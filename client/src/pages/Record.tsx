import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { LevelTracker, LiveLaughCounter, type LevelStatus } from '@thahaka/shared/audio';
import { RECORDER } from '@thahaka/shared/config';
import { mmss, S } from '@thahaka/shared/strings';
import { beep, closeMic, micErrorKind, openMic, watchLevels, type MicError } from '../audio/mic';
import { startChunkRecorder, type ChunkRecorder } from '../audio/recorder';
import { holdWakeLock } from '../audio/wakeLock';
import { LevelBar } from '../components/LevelBar';
import { MicHelp } from '../components/MicHelp';
import { RoomCheck } from '../components/RoomCheck';
import { ScrollingWave, type WavePoint } from '../components/Waveforms';
import { GrinMark } from '../Layout';
import { db } from '../db';
import { createSet, finishSet } from '../sets';
import { clearSetup, loadSetup } from '../voice/setupDraft';
import type { SetupInfo } from '@thahaka/shared/setupParser';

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
  const history = useRef<WavePoint[]>([]);
  const [laughs, setLaughs] = useState(0);
  const [setup, setSetup] = useState<SetupInfo>({});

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
    const info = loadSetup();
    setSetup(info);
    const id = await createSet(baseline, info);
    clearSetup();
    const recorder = startChunkRecorder(mic, id);
    const tracker = new LevelTracker(baseline);
    const counter = new LiveLaughCounter();
    history.current = [];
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
      if (counter.push(t, st.meter)) setLaughs(counter.count);
      history.current.push({ meter: st.meter, laugh: counter.active });
      const max = (RECORDER.liveWaveSec * 1000) / RECORDER.levelIntervalMs;
      if (history.current.length > max * 3) history.current.splice(0, history.current.length - max);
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
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-6 bg-[#0e0e10] text-paper">
          <p className="text-sm uppercase tracking-[0.3em] text-paper/60">{S.getReady}</p>
          <div className="relative flex h-56 w-56 items-center justify-center">
            <span key={phase.n} className="rec-ring absolute inset-0 rounded-full border-4 border-haldi" aria-hidden="true" />
            <span key={`n${phase.n}`} className="rec-count text-9xl font-bold tabular-nums text-haldi" aria-live="assertive">
              {phase.n}
            </span>
          </div>
        </div>
      );
    case 'recording':
    case 'saving': {
      const meter = status?.meter ?? 0;
      const where = [setup.venue, setup.crowdSize ? S.people(setup.crowdSize) : undefined].filter(Boolean).join(' · ');
      return (
        // The stage view: the phone sits on a stool facing the room, so it stays dark and readable from a distance.
        <div className="rec-stage fixed inset-0 z-50 flex flex-col overflow-hidden bg-[#0e0e10] px-5 pb-8 pt-6 text-paper">
          <header className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-paper/80">
              <GrinMark size={22} />
              <span className="text-sm font-semibold">{where || 'thahaka'}</span>
            </span>
            <span className="flex items-center gap-2 rounded-full bg-dead/20 px-3 py-1 text-xs font-bold tracking-widest text-[#ff6b57]">
              <span className="h-2 w-2 animate-pulse rounded-full bg-[#ff4d3a]" /> REC
            </span>
          </header>

          <div className="absolute inset-x-5 top-16 z-10 flex flex-col gap-2" aria-live="assertive">
            {status?.tooFar && <Banner>{S.phoneTooFar}</Banner>}
            {status?.clipping && <Banner>{S.tooLoud}</Banner>}
          </div>

          <div className="flex flex-1 flex-col items-center justify-center gap-6">
            <span className="text-[5.5rem] font-bold leading-none tracking-tight tabular-nums" aria-label={S.elapsed}>
              {mmss(elapsed)}
            </span>
            <div className="h-28 w-full max-w-md">
              <ScrollingWave history={history} />
            </div>
            <div className="flex w-full max-w-md items-center gap-4">
              <div className="flex-1">
                <div className="mb-1.5 flex justify-between text-xs text-paper/60">
                  <span>{S.laughMeter}</span>
                  <span className="tabular-nums">{Math.round(meter * 100)}</span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-paper/10" role="meter" aria-label={S.laughMeter} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(meter * 100)}>
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-paper/70 via-haldi to-[#ff6b57] transition-[width] duration-100"
                    style={{ width: `${Math.max(3, meter * 100)}%` }}
                  />
                </div>
              </div>
              <div className="text-center">
                <span key={laughs} className={`block text-4xl font-bold tabular-nums text-haldi ${laughs ? 'rec-bump' : ''}`}>
                  {laughs}
                </span>
                <span className="text-xs text-paper/60">{S.laughMoments}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-center gap-3">
            <button
              type="button"
              onClick={onStop}
              disabled={phase.k === 'saving'}
              aria-label={S.stop}
              className="relative flex h-24 w-24 items-center justify-center rounded-full border-4 border-paper/20 transition-transform active:scale-95 disabled:opacity-60"
            >
              <span
                className="absolute inset-[-4px] rounded-full border-4 border-transparent border-t-[#ff4d3a]"
                style={{ transform: `rotate(${(elapsed % 60) * 6}deg)` }}
                aria-hidden="true"
              />
              {phase.k === 'saving' ? (
                <span className="h-8 w-8 animate-spin rounded-full border-4 border-paper/30 border-t-paper" />
              ) : (
                <span className="h-9 w-9 rounded-lg bg-[#ff4d3a]" />
              )}
            </button>
            <p className="text-sm text-paper/60" aria-live="polite">
              {phase.k === 'saving' ? S.saving : S.tapToFinish}
            </p>
          </div>
        </div>
      );
    }
  }
}

function Banner({ children }: { children: string }) {
  return <p className="hb-rise rounded-xl bg-haldi px-4 py-3 text-center font-semibold text-ink shadow-lg">{children}</p>;
}
