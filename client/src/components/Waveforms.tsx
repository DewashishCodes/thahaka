import { useEffect, useRef } from 'react';
import { audioContext } from '../audio/mic';

/** Sizes a canvas to its CSS box at device pixel ratio; returns the 2D context and CSS size. */
function fit(canvas: HTMLCanvasElement) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const { width, height } = canvas.getBoundingClientRect();
  if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
  }
  const ctx = canvas.getContext('2d')!;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, width, height };
}

function bar(ctx: CanvasRenderingContext2D, x: number, cy: number, w: number, h: number) {
  const r = Math.min(w / 2, h / 2);
  ctx.beginPath();
  ctx.roundRect(x, cy - h / 2, w, h, r);
  ctx.fill();
}

const reduceMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * Live mirrored bar waveform. With a mic stream it shows the real signal; without one (e.g. while Chrome's speech
 * engine holds the mic on Android) it shows a lively synthetic wave, stronger once `speaking` is true.
 */
export function LiveWaveform({
  stream,
  active,
  speaking = false,
  bars = 28,
  color,
  className = '',
}: {
  stream?: MediaStream | null;
  active: boolean;
  speaking?: boolean;
  bars?: number;
  color?: string;
  className?: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const speakingRef = useRef(speaking);
  speakingRef.current = speaking;

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let analyser: AnalyserNode | null = null;
    let src: MediaStreamAudioSourceNode | null = null;
    if (stream && active) {
      try {
        const ac = audioContext();
        src = ac.createMediaStreamSource(stream);
        analyser = ac.createAnalyser();
        analyser.fftSize = 1024;
        analyser.smoothingTimeConstant = 0.6;
        src.connect(analyser);
      } catch {
        analyser = null;
      }
    }
    const buf = new Uint8Array(analyser?.fftSize ?? 0);
    const levels = new Float32Array(bars);
    let raf = 0;
    const t0 = performance.now();
    const draw = () => {
      const { ctx, width, height } = fit(el);
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = color ?? getComputedStyle(el).color;
      const t = (performance.now() - t0) / 1000;
      if (analyser) analyser.getByteTimeDomainData(buf);
      const seg = Math.floor(buf.length / bars);
      for (let i = 0; i < bars; i++) {
        let target: number;
        if (!active) target = 0.08;
        else if (analyser) {
          let sum = 0;
          for (let k = i * seg; k < (i + 1) * seg; k++) {
            const v = (buf[k]! - 128) / 128;
            sum += v * v;
          }
          target = Math.min(1, Math.sqrt(sum / seg) * 4.5 + 0.06);
        } else {
          const amp = speakingRef.current ? 0.75 : 0.3;
          target = 0.1 + amp * Math.abs(Math.sin(t * 5.5 + i * 0.55) * Math.sin(t * 2.3 + i * 1.7));
        }
        levels[i] = levels[i]! + (target - levels[i]!) * 0.35;
      }
      const gap = 3;
      const w = Math.max(2, (width - gap * (bars - 1)) / bars);
      for (let i = 0; i < bars; i++) bar(ctx, i * (w + gap), height / 2, w, Math.max(3, levels[i]! * height));
      if (!reduceMotion() || active) raf = requestAnimationFrame(draw);
    };
    draw();
    return () => {
      cancelAnimationFrame(raf);
      src?.disconnect();
    };
  }, [stream, active, bars, color]);

  return <canvas ref={canvas} aria-hidden="true" className={`block h-full w-full ${className}`} />;
}

export interface WavePoint {
  /** 0..1 energy above the room. */
  meter: number;
  /** Part of a live laugh moment. */
  laugh: boolean;
}

/**
 * The record screen's scrolling waveform: the last few seconds of the room, newest on the right.
 * Laugh moments glow turmeric. Reads `history` on every frame (no React re-render per sample).
 */
export function ScrollingWave({ history, className = '' }: { history: { current: WavePoint[] }; className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let raf = 0;
    const draw = () => {
      const { ctx, width, height } = fit(el);
      ctx.clearRect(0, 0, width, height);
      const pts = history.current;
      const step = 5;
      const w = 3;
      // Centre line and a "now" marker on the right edge, where new sound comes in.
      ctx.fillStyle = 'rgba(247,245,240,0.08)';
      ctx.fillRect(0, height / 2 - 0.5, width, 1);
      ctx.fillStyle = 'rgba(255,77,58,0.9)';
      ctx.fillRect(width - 1.5, height * 0.1, 1.5, height * 0.8);
      const n = Math.floor(width / step);
      const start = Math.max(0, pts.length - n);
      for (let i = start; i < pts.length; i++) {
        const p = pts[i]!;
        const x = width - 4 - (pts.length - i) * step;
        const age = (pts.length - i) / n;
        const h = Math.max(3, (0.06 + p.meter * 0.94) * height);
        if (p.laugh) {
          ctx.shadowColor = 'rgba(255,194,26,0.8)';
          ctx.shadowBlur = 12;
          ctx.fillStyle = '#ffc21a';
        } else {
          ctx.shadowBlur = 0;
          ctx.fillStyle = `rgba(247,245,240,${0.85 - age * 0.6})`;
        }
        bar(ctx, x, height / 2, w, h);
      }
      ctx.shadowBlur = 0;
      raf = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [history]);
  return <canvas ref={canvas} aria-hidden="true" className={`block h-full w-full ${className}`} />;
}
