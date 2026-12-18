import { useEffect, useRef } from 'react';
import type { AppTheme } from '@/lib/appearance-store';

/**
 * Constellation — Orbital arcs and floating geometric nodes linked by
 * hairline connections. Nodes drift slowly on elliptical paths. The cursor
 * acts as a gravity well, pulling nearby nodes and brightening connections.
 */
export function ConstellationCanvas({ theme }: { theme: AppTheme }) {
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
    type Node = { cx: number; cy: number; rx: number; ry: number; speed: number; phase: number; shape: 'circle' | 'diamond' | 'triangle'; size: number; x: number; y: number };
    let nodes: Node[] = [];

    function build() {
      W = canvas!.width = canvas!.offsetWidth;
      H = canvas!.height = canvas!.offsetHeight;
      const shapes = ['circle', 'diamond', 'triangle'] as const;
      nodes = Array.from({ length: 28 }, () => ({
        cx: Math.random() * W,
        cy: Math.random() * H,
        rx: 30 + Math.random() * 90,
        ry: 20 + Math.random() * 60,
        speed: (Math.random() - 0.5) * 0.008,
        phase: Math.random() * Math.PI * 2,
        shape: shapes[Math.floor(Math.random() * 3)],
        size: 2.5 + Math.random() * 3,
        x: 0, y: 0,
      }));
    }
    build();

    function drawShape(x: number, y: number, s: number, shape: Node['shape'], color: string) {
      ctx!.fillStyle = color;
      ctx!.beginPath();
      if (shape === 'circle') {
        ctx!.arc(x, y, s, 0, Math.PI * 2);
      } else if (shape === 'diamond') {
        ctx!.moveTo(x, y - s);
        ctx!.lineTo(x + s, y);
        ctx!.lineTo(x, y + s);
        ctx!.lineTo(x - s, y);
      } else {
        ctx!.moveTo(x, y - s);
        ctx!.lineTo(x + s * 0.87, y + s * 0.5);
        ctx!.lineTo(x - s * 0.87, y + s * 0.5);
      }
      ctx!.closePath();
      ctx!.fill();
    }

    let raf = 0, t = 0, lastFrame = 0;
    const LINK_DIST = 160;

    function frame(timestamp: number) {
      if (document.hidden) return;
      raf = requestAnimationFrame(frame);
      if (timestamp - lastFrame < 33) return;
      lastFrame = timestamp;
      ctx!.clearRect(0, 0, W, H);
      t += 0.012;

      // Update node positions
      for (const n of nodes) {
        n.phase += n.speed;
        const baseX = n.cx + Math.cos(n.phase) * n.rx;
        const baseY = n.cy + Math.sin(n.phase * 0.7) * n.ry;

        // Gravity pull toward mouse
        const mdx = mouse.current.x - baseX, mdy = mouse.current.y - baseY;
        const mdist = Math.hypot(mdx, mdy);
        const pull = mdist < 180 ? (1 - mdist / 180) * 22 : 0;
        n.x = baseX + (pull > 0 ? (mdx / mdist) * pull : 0);
        n.y = baseY + (pull > 0 ? (mdy / mdist) * pull : 0);
      }

      // Draw orbital ellipse hints
      for (const n of nodes) {
        const alpha = isDark ? 0.03 : 0.04;
        ctx!.beginPath();
        ctx!.ellipse(n.cx, n.cy, n.rx, n.ry, n.phase * 0.1, 0, Math.PI * 2);
        ctx!.strokeStyle = isDark ? `rgba(139,92,246,${alpha})` : `rgba(100,60,200,${alpha})`;
        ctx!.lineWidth = 0.4;
        ctx!.stroke();
      }

      // Draw hairline connections
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i], b = nodes[j];
          const dist = Math.hypot(a.x - b.x, a.y - b.y);
          if (dist < LINK_DIST) {
            const alpha = (1 - dist / LINK_DIST) * (isDark ? 0.2 : 0.16);
            const maLit = Math.max(0, 1 - Math.hypot(mouse.current.x - a.x, mouse.current.y - a.y) / 180);
            const mbLit = Math.max(0, 1 - Math.hypot(mouse.current.x - b.x, mouse.current.y - b.y) / 180);
            const extraAlpha = (maLit + mbLit) * 0.25;
            ctx!.strokeStyle = isDark
              ? `rgba(34,211,238,${alpha + extraAlpha})`
              : `rgba(60,160,210,${alpha + extraAlpha})`;
            ctx!.lineWidth = 0.6;
            ctx!.beginPath(); ctx!.moveTo(a.x, a.y); ctx!.lineTo(b.x, b.y); ctx!.stroke();
          }
        }
      }

      // Draw nodes
      for (const n of nodes) {
        const mdist = Math.hypot(mouse.current.x - n.x, mouse.current.y - n.y);
        const lit = Math.max(0, 1 - mdist / 180);
        const r = isDark ? Math.round(139 + lit * (34 - 139)) : Math.round(100 + lit * 60);
        const g = isDark ? Math.round(92 + lit * (211 - 92)) : Math.round(60 + lit * 140);
        const b = isDark ? Math.round(246 + lit * (238 - 246)) : 220;
        const alpha = isDark ? 0.5 + lit * 0.5 : 0.45 + lit * 0.45;
        drawShape(n.x, n.y, n.size + lit * 2, n.shape, `rgba(${r},${g},${b},${alpha})`);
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
