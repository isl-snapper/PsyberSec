import { useEffect, useRef } from 'react';
import type { AppTheme } from '@/lib/appearance-store';

/**
 * StudioCrosshair — Swiss precision registration marks scattered across the
 * canvas. Each crosshair slowly rotates and bobs. The one nearest the cursor
 * aligns toward it, pulling subtly like a compass needle.
 */
export function StudioCrosshairCanvas({ theme }: { theme: AppTheme }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mouse = useRef({ x: -9999, y: -9999 });

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const isDark = theme === 'dark';

    let W = 0, H = 0;
    type Mark = { x: number; y: number; size: number; phase: number; rot: number; vrot: number };
    let marks: Mark[] = [];

    function build() {
      W = canvas!.width = canvas!.offsetWidth;
      H = canvas!.height = canvas!.offsetHeight;
      marks = [];
      const cols = Math.ceil(W / 120), rows = Math.ceil(H / 100);
      for (let r = 0; r <= rows; r++) {
        for (let c = 0; c <= cols; c++) {
          marks.push({
            x: c * 120 + (Math.random() - 0.5) * 40,
            y: r * 100 + (Math.random() - 0.5) * 36,
            size: 10 + Math.random() * 14,
            phase: Math.random() * Math.PI * 2,
            rot: Math.random() * Math.PI * 2,
            vrot: (Math.random() - 0.5) * 0.004,
          });
        }
      }
    }
    build();

    let raf = 0, t = 0, lastFrame = 0;

    function drawMark(x: number, y: number, s: number, rot: number, alpha: number) {
      ctx!.save();
      ctx!.translate(x, y);
      ctx!.rotate(rot);
      ctx!.strokeStyle = isDark ? `rgba(139,92,246,${alpha})` : `rgba(100,60,200,${alpha})`;
      ctx!.lineWidth = 1;
      const gap = s * 0.25, arm = s;
      ctx!.beginPath();
      ctx!.moveTo(-arm, 0); ctx!.lineTo(-gap, 0);
      ctx!.moveTo(gap, 0); ctx!.lineTo(arm, 0);
      ctx!.moveTo(0, -arm); ctx!.lineTo(0, -gap);
      ctx!.moveTo(0, gap); ctx!.lineTo(0, arm);
      ctx!.stroke();
      // Corner ticks
      const c = s * 0.5;
      ctx!.lineWidth = 0.6;
      ctx!.strokeStyle = isDark ? `rgba(34,211,238,${alpha * 0.6})` : `rgba(60,160,210,${alpha * 0.6})`;
      ctx!.beginPath();
      ctx!.moveTo(-c, -c + s * 0.15); ctx!.lineTo(-c, -c); ctx!.lineTo(-c + s * 0.15, -c);
      ctx!.moveTo(c - s * 0.15, -c); ctx!.lineTo(c, -c); ctx!.lineTo(c, -c + s * 0.15);
      ctx!.moveTo(c, c - s * 0.15); ctx!.lineTo(c, c); ctx!.lineTo(c - s * 0.15, c);
      ctx!.moveTo(-c + s * 0.15, c); ctx!.lineTo(-c, c); ctx!.lineTo(-c, c - s * 0.15);
      ctx!.stroke();
      ctx!.restore();
    }

    function frame(timestamp: number) {
      if (document.hidden) return;
      raf = requestAnimationFrame(frame);
      if (timestamp - lastFrame < 33) return;
      lastFrame = timestamp;
      ctx!.clearRect(0, 0, W, H);
      t += 0.016;

      for (const m of marks) {
        const bob = Math.sin(t * 0.7 + m.phase) * 2;
        const mdist = Math.hypot(mouse.current.x - m.x, mouse.current.y - (m.y + bob));
        const lit = Math.max(0, 1 - mdist / 160);

        // Closest one orients toward cursor
        if (lit > 0.1) {
          const targetRot = Math.atan2(mouse.current.y - m.y, mouse.current.x - m.x);
          m.rot += (targetRot - m.rot) * 0.06 * lit;
        } else {
          m.rot += m.vrot;
        }

        const alpha = isDark ? 0.12 + lit * 0.55 : 0.1 + lit * 0.45;
        drawMark(m.x, m.y + bob, m.size, m.rot, alpha);
      }
    }

    if (!reduce && !document.hidden) raf = requestAnimationFrame(frame);

    const onMove = (e: MouseEvent) => {
      const rect = canvas!.getBoundingClientRect();
      mouse.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };
    const onLeave = () => { mouse.current = { x: -9999, y: -9999 }; };
    const onResize = () => build();
    const onVisibilityChange = () => {
      cancelAnimationFrame(raf);
      if (!reduce && !document.hidden) { lastFrame = 0; raf = requestAnimationFrame(frame); }
    };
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
