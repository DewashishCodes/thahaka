import { useEffect, useRef, useState } from 'react';
import type { FrameScores } from '@thahaka/shared/laughs';

export interface PlotEvent {
  start: number;
  end: number;
  peakDbAboveRoom: number;
  uncertain: boolean;
  kind: 'laugh' | 'applause';
}

export interface Span {
  start: number;
  end: number;
}

interface Props {
  durationSec: number;
  peaks: number[];
  peaksPerSec: number;
  events: PlotEvent[];
  /** Laugh-score line (Lab). */
  frames?: FrameScores[];
  hopSec?: number;
  /** Dashed threshold lines on the score axis (Lab). */
  thresholds?: number[];
  /** Hand labels, drawn as a green band (Lab). */
  labels?: Span[];
  /** Dead zones, shaded red (report). */
  deadZones?: Span[];
  currentTime?: number;
  onSeek?: (t: number) => void;
  /** 1 = fit the width; >1 scrolls horizontally. */
  zoom?: number;
  height?: number;
}

const C = { wave: '#4a4a52', score: '#9a9aa3', threshold: '#e5484d', laugh: '#f5b700', applause: '#3ccf7a', label: '#3ccf7a', head: '#ffffff', dead: 'rgba(229, 72, 77, 0.18)' };
const BAR_ZONE = 36;
const LABEL_ZONE = 6;
const BAR_MAX_DB = 30;

/** Waveform + laugh-score line + laugh bars (solid = certain, dotted = uncertain), tap to seek. */
export function LaughPlot({
  durationSec,
  peaks,
  peaksPerSec,
  events,
  frames,
  hopSec = 0.48,
  thresholds = [],
  labels = [],
  deadZones = [],
  currentTime,
  onSeek,
  zoom = 1,
  height = 140,
}: Props) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [boxWidth, setBoxWidth] = useState(0);
  const width = Math.max(1, Math.round(boxWidth * zoom));

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setBoxWidth(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const cv = canvas.current;
    if (!cv || !width || !durationSec) return;
    const dpr = window.devicePixelRatio || 1;
    cv.width = width * dpr;
    cv.height = height * dpr;
    const ctx = cv.getContext('2d')!;
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, width, height);
    const x = (t: number) => (t / durationSec) * width;
    const plotH = height - BAR_ZONE - LABEL_ZONE;
    const mid = LABEL_ZONE + plotH / 2;

    // Dead zones
    ctx.fillStyle = C.dead;
    deadZones.forEach((z) => ctx.fillRect(x(z.start), 0, x(z.end) - x(z.start), height));

    // Waveform envelope
    ctx.fillStyle = C.wave;
    const px = Math.max(1, width / peaks.length);
    peaks.forEach((p, i) => {
      const h = Math.max(1, p * plotH);
      ctx.fillRect(x(i / peaksPerSec), mid - h / 2, px, h);
    });

    // Hand labels
    ctx.fillStyle = C.label;
    labels.forEach((l) => ctx.fillRect(x(l.start), 0, Math.max(2, x(l.end) - x(l.start)), LABEL_ZONE - 1));

    // Thresholds and laugh-score line (score 0..1 over the plot area)
    const yScore = (s: number) => LABEL_ZONE + plotH - s * plotH;
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = C.threshold;
    thresholds.forEach((t) => {
      ctx.beginPath();
      ctx.moveTo(0, yScore(t));
      ctx.lineTo(width, yScore(t));
      ctx.stroke();
    });
    ctx.setLineDash([]);
    if (frames?.length) {
      ctx.strokeStyle = C.score;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      frames.forEach((f, i) => {
        const t = i * hopSec + 0.48; // frame centre
        const y = yScore(Math.max(f.laugh, f.applause));
        if (i === 0) ctx.moveTo(x(t), y);
        else ctx.lineTo(x(t), y);
      });
      ctx.stroke();
      ctx.lineWidth = 1;
    }

    // Laugh bars: width = duration, height = peak dB above room
    const base = height;
    events.forEach((e) => {
      const color = e.kind === 'applause' ? C.applause : C.laugh;
      const h = Math.max(4, (Math.min(Math.max(e.peakDbAboveRoom, 0), BAR_MAX_DB) / BAR_MAX_DB) * (BAR_ZONE - 4));
      const bx = x(e.start);
      const bw = Math.max(2, x(e.end) - bx);
      if (e.uncertain) {
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = color;
        ctx.strokeRect(bx + 0.5, base - h + 0.5, bw - 1, h - 1);
        ctx.setLineDash([]);
      } else {
        ctx.fillStyle = color;
        ctx.fillRect(bx, base - h, bw, h);
      }
    });

    // Playhead
    if (currentTime !== undefined) {
      ctx.fillStyle = C.head;
      ctx.fillRect(x(currentTime), 0, 1.5, height);
    }
  }, [width, height, durationSec, peaks, peaksPerSec, events, frames, hopSec, thresholds, labels, deadZones, currentTime]);

  return (
    <div ref={box} className="w-full overflow-x-auto rounded-lg bg-black/40">
      <canvas
        ref={canvas}
        style={{ width, height }}
        className={onSeek ? 'cursor-pointer' : ''}
        role="img"
        aria-label={`${events.length} laughs over ${Math.round(durationSec)} seconds`}
        onClick={(e) => {
          if (!onSeek) return;
          const r = e.currentTarget.getBoundingClientRect();
          onSeek(((e.clientX - r.left) / r.width) * durationSec);
        }}
      />
    </div>
  );
}
