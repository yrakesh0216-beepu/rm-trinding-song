import { useEffect, useRef } from 'react';

interface WaveformVisualizerProps {
  isPlaying: boolean;
  getLevels: () => number[];
  className?: string;
}

export function WaveformVisualizer({
  isPlaying,
  getLevels,
  className = 'h-7 w-24',
}: WaveformVisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sizeRef = useRef<{ w: number; h: number; dpr: number }>({ w: 64, h: 24, dpr: 1 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const updateSize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(40, Math.floor(rect.width * dpr));
      const h = Math.max(16, Math.floor(rect.height * dpr));
      sizeRef.current = { w, h, dpr };
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
    };

    updateSize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateSize) : null;
    ro?.observe(canvas);

    let rafId = 0;
    let lastDraw = 0;

    const drawFrame = (now: number) => {
      if (isPlaying && now - lastDraw < 42) {
        rafId = requestAnimationFrame(drawFrame);
        return;
      }
      lastDraw = now;

      const { w, h, dpr } = sizeRef.current;
      ctx.clearRect(0, 0, w, h);
      const levels = getLevels();
      const barCount = Math.min(20, levels.length);
      const gap = 3 * dpr;
      const barW = Math.max(2 * dpr, (w - gap * (barCount - 1)) / barCount);

      ctx.fillStyle = isPlaying ? '#FF4D2D' : 'rgba(244, 244, 245, 0.32)';
      for (let i = 0; i < barCount; i++) {
        const val = isPlaying ? levels[i] : 0.14 + Math.abs(Math.sin(i * 0.65)) * 0.22;
        const barH = Math.max(3 * dpr, val * h * 0.92);
        const x = i * (barW + gap);
        const y = (h - barH) / 2;
        const r = Math.min(barW / 2, barH / 2);
        ctx.beginPath();
        if (typeof ctx.roundRect === 'function') {
          ctx.roundRect(x, y, barW, barH, r);
        } else {
          ctx.moveTo(x + r, y);
          ctx.arcTo(x + barW, y, x + barW, y + barH, r);
          ctx.arcTo(x + barW, y + barH, x, y + barH, r);
          ctx.arcTo(x, y + barH, x, y, r);
          ctx.arcTo(x, y, x + barW, y, r);
          ctx.closePath();
        }
        ctx.fill();
      }

      if (isPlaying) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    drawFrame(performance.now());

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      ro?.disconnect();
    };
  }, [isPlaying, getLevels]);

  return <canvas ref={canvasRef} className={className} aria-hidden="true" />;
}
