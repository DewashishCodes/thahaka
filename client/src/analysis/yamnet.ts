import * as tf from '@tensorflow/tfjs-core';
import '@tensorflow/tfjs-backend-cpu';
import '@tensorflow/tfjs-backend-webgl';
import { loadGraphModel, type GraphModel } from '@tensorflow/tfjs-converter';
import { rmsDb } from '@thahaka/shared/audio';
import { LAUGHS } from '@thahaka/shared/config';
import { classIndices, parseClassMap, type FrameScores } from '@thahaka/shared/laughs';

const MODEL_URL = '/models/yamnet/model.json';
const CLASS_MAP_URL = '/models/yamnet/yamnet_class_map.csv';

interface Yamnet {
  model: GraphModel;
  laughIdx: number[];
  applauseIdx: number[];
  speechIdx: number;
  backend: string;
}

let loading: Promise<Yamnet> | null = null;

/** Loads the bundled model once (WebGL, falling back to CPU) and resolves class indices by display name. */
export function loadYamnet(): Promise<Yamnet> {
  loading ??= (async () => {
    if (!(await tf.setBackend('webgl').catch(() => false))) await tf.setBackend('cpu');
    await tf.ready();
    const [model, csv] = await Promise.all([loadGraphModel(MODEL_URL), fetch(CLASS_MAP_URL).then((r) => r.text())]);
    const names = parseClassMap(csv);
    return {
      model,
      laughIdx: classIndices(names, LAUGHS.laughClasses),
      applauseIdx: classIndices(names, LAUGHS.applauseClasses),
      speechIdx: classIndices(names, [LAUGHS.speechClass])[0]!,
      backend: tf.getBackend(),
    };
  })();
  loading.catch(() => (loading = null)); // allow a retry after a failed load
  return loading;
}

/** Frame dB over [i*hop, i*hop + frameSec], one per hop, from the 16 kHz waveform. */
export function frameDbs(wave: Float32Array, nFrames: number): number[] {
  const sr = LAUGHS.sampleRate;
  const hop = Math.round(LAUGHS.hopSec * sr);
  const len = Math.round(LAUGHS.frameSec * sr);
  return Array.from({ length: nFrames }, (_, i) => rmsDb(wave.subarray(i * hop, Math.min(i * hop + len, wave.length))));
}

/** Number of hop-aligned frames for a waveform (a frame starts every hop before the end). */
export const frameCount = (samples: number) => Math.max(1, Math.ceil(samples / Math.round(LAUGHS.hopSec * LAUGHS.sampleRate)));

/**
 * Runs YAMNet over ~30 s slices so memory stays flat on long sets (PRD §7.1).
 * Slices start every `hopsPerStep` hops (28.8 s) and are 30 s long, so slice frames 0..hopsPerStep-1 lie fully
 * inside their slice and line up exactly with the global hop grid; the next slice supplies the rest.
 */
export async function yamnetFrames(wave: Float32Array, onProgress?: (fraction: number) => void): Promise<FrameScores[]> {
  const y = await loadYamnet();
  const sr = LAUGHS.sampleRate;
  const hop = Math.round(LAUGHS.hopSec * sr);
  // 60: frame 59 spans 28.32–29.28 s, inside the 30 s slice. Slices overlap by 1.2 s.
  const hopsPerStep = Math.floor((LAUGHS.sliceSec - LAUGHS.frameSec) / LAUGHS.hopSec);
  const step = hopsPerStep * hop;
  const sliceLen = LAUGHS.sliceSec * sr;
  const n = frameCount(wave.length);
  const dbs = frameDbs(wave, n);
  const out: FrameScores[] = new Array(n);

  for (let s = 0; s * step < wave.length; s++) {
    const start = s * step;
    const slice = wave.subarray(start, Math.min(start + sliceLen, wave.length));
    const scores = tf.tidy(() => {
      const res = y.model.predict(tf.tensor1d(slice)) as tf.Tensor[] | tf.Tensor;
      return (Array.isArray(res) ? res[0]! : res).arraySync() as number[][];
    });
    const isLast = start + sliceLen >= wave.length;
    for (let j = 0; j < scores.length && (isLast || j < hopsPerStep); j++) {
      const i = s * hopsPerStep + j;
      if (i >= n) break;
      const row = scores[j]!;
      out[i] = {
        laugh: Math.max(...y.laughIdx.map((k) => row[k]!)),
        applause: Math.max(...y.applauseIdx.map((k) => row[k]!)),
        speech: row[y.speechIdx]!,
        db: dbs[i]!,
      };
    }
    onProgress?.(Math.min(1, (start + slice.length) / wave.length));
    await new Promise((r) => setTimeout(r)); // let the progress bar paint
    if (isLast) break;
  }
  // YAMNet emits fewer frames than the hop grid at the very end of a set; fill with dB only.
  for (let i = 0; i < n; i++) out[i] ??= { laugh: 0, applause: 0, speech: 0, db: dbs[i]! };
  return out;
}

/** Energy-only frames (LAUGHS.detector = 'energy' fallback): no model, just dB. */
export function energyFrames(wave: Float32Array): FrameScores[] {
  return frameDbs(wave, frameCount(wave.length)).map((db) => ({ laugh: 0, applause: 0, speech: 0, db }));
}

export async function yamnetBackend(): Promise<string> {
  return (await loadYamnet()).backend;
}
