import { useEffect, useRef } from 'react';
import type { AppTheme } from '@/lib/appearance-store';

/**
 * ContourBlueprint — Topographic contour rings that radiate from the cursor
 * position like a sonar ping on a blueprint. Blueprint grid lines underlay.
 * At rest, rings pulse from center. Mouse snaps the origin dramatically.
 */
export function ContourBlueprintCanvas({ theme }: { theme: AppTheme }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mouse = useRef({ x: -1, y: -1 });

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

    const RING_COUNT = 14;
    const rings = Array.from({ length: RING_COUNT }, (_, i) => ({
      phase: (i / RING_COUNT) * Math.PI * 2,
    }));

    let raf = 0, t = 0, lastFrame = 0;
    let cx = 0.5, cy = 0.5;

    function frame(timestamp: number) {
      if (document.hidden) return;
      raf = requestAnimationFrame(frame);
      if (timestamp - lastFrame < 33) return;
      lastFrame = timestamp;
      ctx!.clearRect(0, 0, W, H);
      t += 0.012;

      const tx = mouse.current.x >= 0 ? mouse.current.x / W : 0.5;
      const ty = mouse.current.y >= 0 ? mouse.current.y / H : 0.5;
      cx += (tx - cx) * 0.04; cy += (ty - cy) * 0.04;

      const ox = cx * W, oy = cy * H;
      const maxR = Math.hypot(W, H) * 0.72;

      // Blueprint grid
      const gS = 36, ga = isDark ? 0.055 : 0.07;
      ctx!.strokeStyle = isDark ? `rgba(34,211,238,${ga})` : `rgba(60,120,200,${ga})`;
      ctx!.lineWidth = 0.5;
      for (let x = 0; x <= W; x += gS) { ctx!.beginPath(); ctx!.moveTo(x, 0); ctx!.lineTo(x, H); ctx!.stroke(); }
      for (let y = 0; y <= H; y += gS) { ctx!.beginPath(); ctx!.moveTo(0, y); ctx!.lineTo(W, y); ctx!.stroke(); }

      // Contour rings
      for (const ring of rings) {
        const prog = ((t * 0.35 + ring.phase / (Math.PI * 2)) % 1 + 1) % 1;
        const radius = prog * maxR;
        const alpha = Math.sin(prog * Math.PI) * (isDark ? 0.22 : 0.18);
        ctx!.beginPath(); ctx!.arc(ox, oy, radius, 0, Math.PI * 2);
        ctx!.strokeStyle = isDark ? `rgba(34,211,238,${alpha})` : `rgba(60,120,200,${alpha})`;
        ctx!.lineWidth = 1.2; ctx!.stroke();
      }

      // Cross-hair at origin
      const ch = 18, gap = 5;
      ctx!.strokeStyle = isDark ? 'rgba(139,92,246,0.55)' : 'rgba(100,60,200,0.5)';
      ctx!.lineWidth = 1;
      ctx!.beginPath();
      ctx!.moveTo(ox - ch, oy); ctx!.lineTo(ox - gap, oy);
      ctx!.moveTo(ox + gap, oy); ctx!.lineTo(ox + ch, oy);
      ctx!.moveTo(ox, oy - ch); ctx!.lineTo(ox, oy - gap);
      ctx!.moveTo(ox, oy + gap); ctx!.lineTo(ox, oy + ch);
      ctx!.stroke();
      ctx!.beginPath(); ctx!.arc(ox, oy, gap, 0, Math.PI * 2); ctx!.stroke();
    }

    if (!reduce && !document.hidden) raf = requestAnimationFrame(frame);

    const onMove = (e: MouseEvent) => {
      const rect = canvas!.getBoundingClientRect();
      mouse.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };
    const onLeave = () => { mouse.current = { x: -1, y: -1 }; };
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
