import { countClipped, rmsDb } from '@thahaka/shared/audio';
import { RECORDER } from '@thahaka/shared/config';

export type MicError = 'denied' | 'no-mic' | 'unsupported' | 'other';

/** Opens the mic with browser processing off: echo cancellation, noise suppression and AGC all eat crowd laughter. */
export async function openMic(): Promise<MediaStream> {
  if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error('getUserMedia unsupported'), { name: 'NotSupportedError' });
  return navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
  });
}

export function micErrorKind(err: unknown): MicError {
  const name = (err as { name?: string })?.name;
  if (name === 'NotAllowedError' || name === 'SecurityError') return 'denied';
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return 'no-mic';
  if (name === 'NotSupportedError') return 'unsupported';
  return 'other';
}

export function closeMic(stream: MediaStream | null) {
  stream?.getTracks().forEach((t) => t.stop());
}

let ctx: AudioContext | null = null;
/** One shared AudioContext for level metering and beeps. */
export function audioContext(): AudioContext {
  ctx ??= new AudioContext();
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

export interface MicLevel {
  db: number;
  clipped: number;
  total: number;
}

/**
 * Samples the mic every RECORDER.levelIntervalMs and reports RMS dBFS and clipped-sample counts.
 * shortcut: AnalyserNode sees ~2048 samples per tick, not every sample; upgrade to an AudioWorklet if clipping detection proves too coarse.
 */
export function watchLevels(stream: MediaStream, onLevel: (l: MicLevel) => void): () => void {
  const ac = audioContext();
  const src = ac.createMediaStreamSource(stream);
  const analyser = ac.createAnalyser();
  analyser.fftSize = 2048;
  src.connect(analyser);
  const buf = new Float32Array(analyser.fftSize);
  const id = setInterval(() => {
    analyser.getFloatTimeDomainData(buf);
    onLevel({ db: rmsDb(buf), clipped: countClipped(buf), total: buf.length });
  }, RECORDER.levelIntervalMs);
  return () => {
    clearInterval(id);
    src.disconnect();
  };
}

/** Short sine beep for the 3-2-1 countdown. */
export function beep(freq = 880, ms = 150) {
  const ac = audioContext();
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.25, ac.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + ms / 1000);
  osc.connect(gain).connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + ms / 1000);
}
