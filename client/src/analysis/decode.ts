import { LAUGHS } from '@thahaka/shared/config';

/**
 * Decodes any browser-playable audio to 16 kHz mono (PRD §7.1).
 * decodeAudioData resamples to its context's rate, so decoding in a 16 kHz OfflineAudioContext does both steps.
 */
export async function decodeTo16kMono(blob: Blob): Promise<Float32Array> {
  const ctx = new OfflineAudioContext(1, 1, LAUGHS.sampleRate);
  const audio = await ctx.decodeAudioData(await blob.arrayBuffer());
  if (audio.numberOfChannels === 1) return audio.getChannelData(0);
  const out = new Float32Array(audio.length);
  for (let c = 0; c < audio.numberOfChannels; c++) {
    const ch = audio.getChannelData(c);
    for (let i = 0; i < out.length; i++) out[i]! += ch[i]! / audio.numberOfChannels;
  }
  return out;
}

/** Max |sample| per window, for drawing the waveform. */
export function peaks(wave: Float32Array, sampleRate: number, perSec: number): number[] {
  const step = Math.max(1, Math.floor(sampleRate / perSec));
  const out: number[] = [];
  for (let i = 0; i < wave.length; i += step) {
    let m = 0;
    for (let j = i; j < Math.min(i + step, wave.length); j++) m = Math.max(m, Math.abs(wave[j]!));
    out.push(Math.round(m * 1000) / 1000);
  }
  return out;
}
