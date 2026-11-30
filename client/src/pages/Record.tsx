import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { LevelTracker, LiveLaughCounter, type LevelStatus } from '@thahaka/shared/audio';
import { RECORDER } from '@thahaka/shared/config';
import { mmss, S } from '@thahaka/shared/strings';
import { beep, closeMic, micErrorKind, openMic, watchLevels, type MicError } from '../audio/mic';
import { startChunkRecorder, type ChunkRecorder } from '../audio/recorder';
import { holdWakeLock } from '../audio/wakeLock';
import { MicHelp } from '../components/MicHelp';
import { RoomCheck } from '../components/RoomCheck';
import { LaughMeter } from '../components/LaughMeter';
import { LiveWaveform, ScrollingWave, type WavePoint } from '../components/Waveforms';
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
    setSetup(loadSetup());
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
    case 'recording':
    case 'saving': {
      const counting = phase.k === 'countdown';
      const meter = counting ? 0 : (status?.meter ?? 0);
      const where = [setup.venue, setup.crowdSize ? S.people(setup.crowdSize) : undefined].filter(Boolean).join(' · ');
      const R = 52;
      const C = 2 * Math.PI * R;
      return (
        // One stage view from 3-2-1 to STOP: the phone sits on a stool facing the room, so it stays dark and readable
        // from a distance, and nothing jumps when the countdown hands over to the timer.
        <div className="rec-stage fixed inset-0 z-50 flex flex-col overflow-hidden bg-[#0e0e10] px-5 pb-7 pt-5 text-paper">
          <header className="mx-auto flex w-full max-w-md items-center justify-between">
            <span className="flex min-w-0 items-center gap-2 text-paper/85">
              <span className="text-haldi"><GrinMark size={22} /></span>
              <span className="truncate text-sm font-semibold">{where || S.appName}</span>
            </span>
            {counting ? (
              <span className="rounded-full bg-haldi/15 px-3 py-1 text-xs font-bold tracking-widest text-haldi">READY</span>
            ) : (
              <span className="flex items-center gap-2 rounded-full bg-dead/20 px-3 py-1 text-xs font-bold tracking-widest text-[#ff6b57]">
                <span className="h-2 w-2 animate-pulse rounded-full bg-[#ff4d3a]" /> REC
              </span>
            )}
          </header>

          <div className="absolute inset-x-5 top-16 z-10 mx-auto flex max-w-md flex-col gap-2" aria-live="assertive">
            {status?.tooFar && !counting && <Banner>{S.phoneTooFar}</Banner>}
            {status?.clipping && !counting && <Banner>{S.tooLoud}</Banner>}
          </div>

          <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-7">
            <div className="flex flex-col items-center gap-4">
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-paper/55">{counting ? S.getReady : S.recording}</p>
              <div className="relative flex h-32 items-center justify-center">
                {counting ? (
                  <>
                    <span key={phase.n} className="rec-ring absolute h-32 w-32 rounded-full border-4 border-haldi" aria-hidden="true" />
                    <span key={`n${phase.n}`} className="rec-count text-[6.5rem] font-bold leading-none tabular-nums text-haldi" aria-live="assertive">
                      {phase.n}
                    </span>
                  </>
                ) : (
                  <span className="text-[5.5rem] font-bold leading-none tracking-tight tabular-nums" aria-label={S.elapsed}>
                    {mmss(elapsed)}
                  </span>
                )}
              </div>
            </div>

            <div className="relative h-32 rounded-2xl border border-paper/[0.07] bg-paper/[0.03] px-3 py-4">
              <span className="absolute left-3 top-2 text-[10px] font-semibold uppercase tracking-[0.25em] text-paper/35">{S.liveRoom}</span>
              <div className={`h-full ${counting ? 'text-paper/35' : ''}`}>
                {counting ? <LiveWaveform stream={stream.current} active bars={40} /> : <ScrollingWave history={history} />}
              </div>
            </div>

            <LaughMeter meter={meter} />

            <div className="flex items-center justify-between rounded-2xl bg-paper/[0.05] px-4 py-3">
              <span className="flex items-center gap-2 text-sm text-paper/70">
                <span className="text-haldi"><GrinMark size={18} /></span>
                {S.laughMoments}
              </span>
              <span key={laughs} className={`text-3xl font-bold tabular-nums text-haldi ${laughs ? 'rec-bump' : ''}`}>
                {laughs}
              </span>
            </div>
          </div>

          <div className="flex flex-col items-center gap-3 pt-4">
            <button
              type="button"
              onClick={onStop}
              disabled={phase.k !== 'recording'}
              aria-label={S.stop}
              className="relative flex h-24 w-24 items-center justify-center rounded-full transition-transform active:scale-95 disabled:opacity-70"
            >
              <svg viewBox="0 0 120 120" className="absolute inset-0 -rotate-90" aria-hidden="true">
                <circle cx="60" cy="60" r={R} fill="none" className="stroke-paper/15" strokeWidth="6" />
                <circle
                  cx="60"
                  cy="60"
                  r={R}
                  fill="none"
                  stroke={counting ? '#ffc21a' : '#ff4d3a'}
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={C}
                  // Countdown: the ring fills to START. Recording: it sweeps once a minute.
                  strokeDashoffset={C * (1 - (counting ? (RECORDER.countdownSec - phase.n + 1) / RECORDER.countdownSec : (elapsed % 60) / 60))}
                  style={{ transition: 'stroke-dashoffset 0.4s ease-out' }}
                />
              </svg>
              {phase.k === 'saving' ? (
                <span className="h-8 w-8 animate-spin rounded-full border-4 border-paper/30 border-t-paper" />
              ) : (
                <span className={`h-9 w-9 rounded-lg ${counting ? 'bg-paper/20' : 'bg-[#ff4d3a]'}`} />
              )}
            </button>
            <p className="text-sm text-paper/60" aria-live="polite">
              {counting ? S.startingIn(phase.n) : phase.k === 'saving' ? S.saving : S.tapToFinish}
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
