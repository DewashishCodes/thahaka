import { RECORDER, ROOM } from './config';

/** RMS of a block of samples in dBFS (full scale = 0 dB). Digital silence is floored. */
export function rmsDb(samples: ArrayLike<number>): number {
  if (samples.length === 0) return RECORDER.silenceFloorDb;
  let sum = 0;
  for (let i = 0; i < samples.length; i++) sum += samples[i]! * samples[i]!;
  const rms = Math.sqrt(sum / samples.length);
  return rms > 0 ? Math.max(20 * Math.log10(rms), RECORDER.silenceFloorDb) : RECORDER.silenceFloorDb;
}

/** Number of samples with |x| above the clip level. */
export function countClipped(samples: ArrayLike<number>, level: number = RECORDER.clipLevel): number {
  let n = 0;
  for (let i = 0; i < samples.length; i++) if (Math.abs(samples[i]!) > level) n++;
  return n;
}

export function median(xs: number[]): number {
  if (xs.length === 0) return NaN;
  const s = [...xs].sort((a, b) => a - b);
  const mid = s.length >> 1;
  return s.length % 2 ? s[mid]! : (s[mid - 1]! + s[mid]!) / 2;
}

/** Room baseline from per-frame dB levels. Median, so one cough or clink doesn't skew it. */
export function baselineDb(frameDbs: number[]): number {
  return frameDbs.length ? median(frameDbs) : RECORDER.silenceFloorDb;
}

export const isNoisyRoom = (baseline: number) => baseline >= ROOM.noisyBaselineDb;

export interface LevelFrame {
  /** Seconds since recording started. */
  t: number;
  db: number;
  clipped: number;
  total: number;
}

export interface LevelStatus {
  /** Live energy meter, 0..1 (RMS above baseline, smoothed). */
  meter: number;
  /** "Phone door hai, paas rakho." */
  tooFar: boolean;
  /** "Too loud, phone mic se door karo." */
  clipping: boolean;
  /** No speech-level audio for RECORDER.autoStopSilenceSec. */
  autoStop: boolean;
  /** Current baseline (provisional while it's still being measured from the recording). */
  baseline: number;
}

/**
 * Turns level frames from the mic into the record screen's meter, banners and auto-stop (PRD §6 Step 4, §8).
 * If the room check was skipped (baseline null), the first ROOM.checkSec of the recording become the baseline.
 */
export class LevelTracker {
  private recent: LevelFrame[] = [];
  private firstFrames: number[] = [];
  private lastSpeechAt = 0;
  private meter = 0;
  private fixedBaseline: number | null;
  private cfg: typeof RECORDER;

  constructor(baseline: number | null, cfg: typeof RECORDER = RECORDER) {
    this.fixedBaseline = baseline;
    this.cfg = cfg;
  }

  get baseline(): number {
    return this.fixedBaseline ?? baselineDb(this.firstFrames);
  }

  /** The baseline once it's final: always, unless the room check was skipped and < 10 s have passed. */
  get finalBaseline(): number | null {
    return this.fixedBaseline;
  }

  push(f: LevelFrame): LevelStatus {
    if (this.fixedBaseline === null) {
      if (f.t < ROOM.checkSec) this.firstFrames.push(f.db);
      else this.fixedBaseline = baselineDb(this.firstFrames.length ? this.firstFrames : [f.db]);
    }
    const base = this.baseline;
    const keepSec = Math.max(this.cfg.clipWindowSec, this.cfg.tooFarLookbackSec);
    this.recent.push(f);
    while (this.recent.length && this.recent[0]!.t < f.t - keepSec) this.recent.shift();

    const speechLevel = base + this.cfg.tooFarDbAbove;
    if (f.db >= speechLevel) this.lastSpeechAt = f.t;

    const target = Math.min(Math.max((f.db - base) / this.cfg.meterRangeDb, 0), 1);
    this.meter += (target - this.meter) * this.cfg.meterSmoothing;

    let total = 0;
    let clipped = 0;
    let loudest = -Infinity;
    for (const r of this.recent) {
      if (r.t > f.t - this.cfg.clipWindowSec) {
        total += r.total;
        clipped += r.clipped;
      }
      if (r.t > f.t - this.cfg.tooFarLookbackSec) loudest = Math.max(loudest, r.db);
    }

    return {
      meter: this.meter,
      clipping: total > 0 && clipped / total > this.cfg.clipFraction,
      tooFar: f.t >= this.cfg.tooFarGraceSec && f.t <= this.cfg.tooFarWindowSec && loudest < speechLevel,
      autoStop: f.t - this.lastSpeechAt >= this.cfg.autoStopSilenceSec,
      baseline: base,
    };
  }
}

/**
 * Counts laugh moments live during the set from the energy meter (no model runs while recording, PRD §7.1).
 * A moment is the meter staying at RECORDER.liveLaughMeter or above for liveLaughMinSec; the next one needs a quiet gap.
 * It's a rough cheer-up for the performer: YAMNet does the real counting after STOP.
 */
export class LiveLaughCounter {
  count = 0;
  /** True while the current loud stretch has been counted. */
  active = false;
  private loudSince: number | null = null;
  private quietSince: number | null = 0;

  constructor(private cfg: typeof RECORDER = RECORDER) {}

  /** Feed one meter reading (0..1) at time t (s). Returns true when a new laugh moment was just counted. */
  push(t: number, meter: number): boolean {
    if (meter >= this.cfg.liveLaughMeter) {
      this.quietSince = null;
      this.loudSince ??= t;
      if (!this.active && t - this.loudSince >= this.cfg.liveLaughMinSec) {
        this.active = true;
        this.count++;
        return true;
      }
    } else {
      this.loudSince = null;
      this.quietSince ??= t;
      if (this.active && t - this.quietSince >= this.cfg.liveLaughGapSec) this.active = false;
    }
    return false;
  }
}
