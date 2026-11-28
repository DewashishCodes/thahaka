import { RECORDER } from '@thahaka/shared/config';
import { db } from '../db';

export interface ChunkRecorder {
  /** Seconds since recording started. */
  elapsed(): number;
  /** Stops, waits for the last chunk to be saved, and resolves with the duration in seconds. */
  stop(): Promise<number>;
}

const MIME_TYPES = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'];

/**
 * Records the stream with MediaRecorder and writes a Chunk row every RECORDER.chunkSec,
 * so at most one chunk is lost if the tab crashes.
 */
export function startChunkRecorder(stream: MediaStream, setId: string): ChunkRecorder {
  const mimeType = MIME_TYPES.find((t) => MediaRecorder.isTypeSupported(t));
  const rec = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
  const t0 = performance.now();
  const elapsed = () => (performance.now() - t0) / 1000;
  let seq = 0;
  // Writes are chained so chunks land in order; a failed write is logged and the chain keeps going.
  let writes: Promise<void> = Promise.resolve();

  rec.ondataavailable = (e) => {
    if (!e.data.size) return;
    const chunk = { setId, seq: seq++, blob: e.data };
    const durationSec = elapsed();
    writes = writes
      .then(() =>
        db.transaction('rw', db.chunks, db.sets, async () => {
          await db.chunks.add(chunk);
          await db.sets.update(setId, { durationSec });
        }),
      )
      .catch((err) => console.error('Chunk save failed', err));
  };

  rec.start(RECORDER.chunkSec * 1000);

  return {
    elapsed,
    stop: () =>
      new Promise<number>((resolve) => {
        const done = () => void writes.then(() => resolve(elapsed()));
        if (rec.state === 'inactive') return done();
        rec.onstop = done; // fires after the final dataavailable
        rec.stop();
      }),
  };
}
