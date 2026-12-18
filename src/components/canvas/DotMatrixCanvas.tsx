import { useEffect, useRef } from 'react';
import type { AppTheme } from '@/lib/appearance-store';

/**
 * DotMatrix — Dense interactive dot field. Dots spring away from the cursor
 * and glow violet→cyan on proximity. Each dot breathes with a unique phase.
 */
export function DotMatrixCanvas({ theme }: { theme: AppTheme }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mouse = useRef({ x: -9999, y: -9999 });

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const isDark = theme === 'dark';

    // A wider grid keeps the interactive background lightweight on large displays.
    const SPACING = 36, BASE_R = 1.6, REPEL = 90;
    let W = 0, H = 0;
    let dots: { bx: number; by: number; ox: number; oy: number; phase: number }[] = [];

    function build() {
      W = canvas!.width = canvas!.offsetWidth;
      H = canvas!.height = canvas!.offsetHeight;
      dots = [];
      const cols = Math.ceil(W / SPACING);
      const rows = Math.ceil(H / SPACING);
      for (let r = 0; r <= rows; r++)
        for (let c = 0; c <= cols; c++)
          dots.push({ bx: c * SPACING, by: r * SPACING, ox: 0, oy: 0, phase: Math.random() * Math.PI * 2 });
    }
    build();

    let raf = 0, t = 0, lastFrame = 0;

    function frame(timestamp: number) {
      raf = requestAnimationFrame(frame);
      if (timestamp - lastFrame < 33) return;
      lastFrame = timestamp;
      ctx!.clearRect(0, 0, W, H);
      t += 0.016;
      for (const d of dots) {
        const breathY = Math.sin(t * 0.9 + d.phase) * 2.5;
        const tx = d.bx, ty = d.by + breathY;
        const dx = mouse.current.x - tx, dy = mouse.current.y - ty;
        const dist = Math.hypot(dx, dy);
        let rx = 0, ry = 0;
        if (dist < REPEL && dist > 0) {
          const force = (1 - dist / REPEL) ** 2 * 18;
          rx = -(dx / dist) * force; ry = -(dy / dist) * force;
        }
        d.ox += (rx - d.ox) * 0.12;
        d.oy += (ry - d.oy) * 0.12;
        const fx = tx + d.ox, fy = ty + d.oy;
        const prox = Math.max(0, 1 - dist / REPEL);
        const alpha = isDark ? 0.18 + prox * 0.72 : 0.22 + prox * 0.55;
        const r = Math.round(isDark ? 139 + prox * (34 - 139) : 100 + prox * (60 - 100));
        const g = Math.round(isDark ? 92 + prox * (211 - 92) : 60 + prox * (160 - 60));
        const b = Math.round(isDark ? 246 + prox * (238 - 246) : 200 + prox * (220 - 200));
        ctx!.fillStyle = `rgba(${r},${g},${b},${alpha})`;
        const radius = BASE_R + prox * 2.2;
        ctx!.beginPath();
        ctx!.arc(fx, fy, radius, 0, Math.PI * 2);
        ctx!.fill();
      }
    }

    const onVisibilityChange = () => {
      cancelAnimationFrame(raf);
      if (!reduce && !document.hidden) {
        lastFrame = 0;
        raf = requestAnimationFrame(frame);
      }
    };
    if (!reduce && !document.hidden) raf = requestAnimationFrame(frame);

    const onMove = (e: MouseEvent) => {
      const rect = canvas!.getBoundingClientRect();
      mouse.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };
    const onLeave = () => { mouse.current = { x: -9999, y: -9999 }; };
    const onResize = () => build();
    window.addEventListener('mousemove', onMove);
    document.addEventListener('visibilitychange', onVisibilityChange);
    canvas.addEventListener('mouseleave', onLeave);
    window.addEventListener('resize', onResize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('mousemove', onMove);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      canvas!.removeEventListener('mouseleave', onLeave);
      window.removeEventListener('resize', onResize);
    };
  }, [theme]);

  return <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden />;
}
