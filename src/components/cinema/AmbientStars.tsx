import { useEffect, useRef } from 'react';
import { useSettings } from '../../context/SettingsContext';

interface Star {
  x: number;
  y: number;
  r: number;
  alpha: number;
  speed: number;
  phase: number;
  gold: boolean;
}

export function AmbientStars() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { reducedMotion } = useSettings();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const count = width < 640 ? 48 : 88;
    const stars: Star[] = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.6 + Math.random() * 1.4,
      alpha: 0.16 + Math.random() * 0.42,
      speed: 0.004 + Math.random() * 0.012,
      phase: Math.random() * Math.PI * 2,
      gold: Math.random() < 0.36,
    }));

    const draw = (time: number) => {
      ctx.clearRect(0, 0, width, height);
      for (const s of stars) {
        const twinkle = reducedMotion ? 1 : 0.65 + 0.35 * Math.sin(time * 0.0012 + s.phase);
        const yPos = reducedMotion ? s.y : (s.y - time * s.speed * 0.8) % height;
        const yWrapped = yPos < 0 ? yPos + height : yPos;

        ctx.beginPath();
        ctx.arc(s.x, yWrapped, s.r, 0, Math.PI * 2);
        ctx.fillStyle = s.gold
          ? `rgba(214, 173, 98, ${s.alpha * twinkle})`
          : `rgba(247, 235, 213, ${s.alpha * twinkle * 0.85})`;
        ctx.fill();
      }
      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    draw(0);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [reducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-0 opacity-75"
    />
  );
}
