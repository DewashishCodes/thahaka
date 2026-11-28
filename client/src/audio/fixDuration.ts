import type { SyntheticEvent } from 'react';

/**
 * onLoadedMetadata handler. MediaRecorder WebM has no duration header, so the player shows ∞ and can't seek.
 * Seeking far past the end makes Chrome scan the file and learn the real duration.
 */
export function fixDuration(e: SyntheticEvent<HTMLAudioElement>) {
  const a = e.currentTarget;
  if (a.duration !== Infinity) return;
  a.addEventListener('durationchange', () => (a.currentTime = 0), { once: true });
  a.currentTime = 1e101;
}
