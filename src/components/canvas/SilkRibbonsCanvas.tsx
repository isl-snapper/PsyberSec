import { useEffect, useRef } from 'react';
import type { AppTheme } from '@/lib/appearance-store';

/**
 * SilkRibbons — Translucent sinusoidal ribbon planes that flow like aurora.
 * Each ribbon is a closed sine path with two edges. Mouse Y-position modulates
 * turbulence amplitude, creating gentle or dramatic wave behaviour.
 */
export function SilkRibbonsCanvas({ theme }: { theme: AppTheme }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mouse = useRef({ x: 0.5, y: 0.5 });

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const isDark = theme === 'dark';

    let W = 0, H = 0;
    function build() {
      W = canvas!.width = canvas!.offsetWidth;
      H = canvas!.height = canvas!.offsetHeight;
    }
    build();

    const RIBBONS = [
      { r: isDark ? 139 : 160, g: isDark ? 92 : 100, b: isDark ? 246 : 255, speed: 0.4, amp: 0.09, freq: 1.2, yBase: 0.35 },
      { r: isDark ? 34 : 60, g: isDark ? 211 : 180, b: isDark ? 238 : 220, speed: 0.28, amp: 0.07, freq: 0.8, yBase: 0.52 },
      { r: isDark ? 236 : 220, g: isDark ? 72 : 100, b: isDark ? 153 : 180, speed: 0.5, amp: 0.055, freq: 1.5, yBase: 0.68 },
      { r: isDark ? 100 : 120, g: isDark ? 60 : 80, b: isDark ? 200 : 220, speed: 0.22, amp: 0.08, freq: 1.0, yBase: 0.2 },
    ];

    let raf = 0, t = 0, lastFrame = 0;

    function frame(timestamp: number) {
      if (document.hidden) return;
      raf = requestAnimationFrame(frame);
      if (timestamp - lastFrame < 33) return;
      lastFrame = timestamp;
      ctx!.clearRect(0, 0, W, H);
      t += 0.012;
      const turbulence = 0.6 + mouse.current.y * 1.6;

      for (const rib of RIBBONS) {
        const { r, g, b, speed, amp, freq, yBase } = rib;
        const baseY = yBase * H;
        const amplitude = amp * H * turbulence;
        const thickness = H * 0.1;

        ctx!.beginPath();
        for (let x = 0; x <= W; x += 6) {
          const ph = (x / W) * Math.PI * 2 * freq + t * speed;
          const y = baseY + Math.sin(ph) * amplitude + Math.sin(ph * 1.7 + 1.2) * amplitude * 0.4;
          x === 0 ? ctx!.moveTo(x, y) : ctx!.lineTo(x, y);
        }
        for (let x = W; x >= 0; x -= 6) {
          const ph = (x / W) * Math.PI * 2 * freq + t * speed + 0.6;
          const y = baseY + thickness + Math.sin(ph) * amplitude * 0.6 + Math.sin(ph * 1.3 + 0.9) * amplitude * 0.3;
          ctx!.lineTo(x, y);
        }
        ctx!.closePath();

        const alpha = isDark ? 0.07 : 0.055;
        const grad = ctx!.createLinearGradient(0, baseY - amplitude, 0, baseY + amplitude + thickness);
        grad.addColorStop(0, `rgba(${r},${g},${b},0)`);
        grad.addColorStop(0.4, `rgba(${r},${g},${b},${alpha * 2.2})`);
        grad.addColorStop(0.65, `rgba(${r},${g},${b},${alpha})`);
        grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
        ctx!.fillStyle = grad;
        ctx!.fill();
      }
    }

    if (!reduce && !document.hidden) raf = requestAnimationFrame(frame);

    const onMove = (e: MouseEvent) => {
      mouse.current = { x: e.clientX / window.innerWidth, y: e.clientY / window.innerHeight };
    };
    const onResize = () => build();
    const onVisibilityChange = () => {
      cancelAnimationFrame(raf);
      if (!reduce && !document.hidden) { lastFrame = 0; raf = requestAnimationFrame(frame); }
    };
    window.addEventListener('mousemove', onMove);
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('resize', onResize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('mousemove', onMove);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('resize', onResize);
    };
  }, [theme]);

  return <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden />;
}
