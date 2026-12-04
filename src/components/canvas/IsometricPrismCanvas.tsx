import { useEffect, useRef } from 'react';
import type { AppTheme } from '@/lib/appearance-store';

/**
 * IsometricPrism — Slowly shifting 3D isometric diamond lattice. Each cell
 * has top/left/right faces with different shading. Mouse proximity lights up
 * individual facets with a blue-violet glow.
 */
export function IsometricPrismCanvas({ theme }: { theme: AppTheme }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mouse = useRef({ x: -9999, y: -9999 });

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const isDark = theme === 'dark';

    const IW = 60, IH = 32;
    let W = 0, H = 0;
    function build() {
      W = canvas!.width = canvas!.offsetWidth;
      H = canvas!.height = canvas!.offsetHeight;
    }
    build();

    function iso(col: number, row: number, z: number): [number, number] {
      return [
        W / 2 + (col - row) * (IW / 2),
        H / 2 + (col + row) * (IH / 2) - z * IH,
      ];
    }

    function face(pts: [number, number][], fill: string) {
      ctx!.beginPath();
      ctx!.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) ctx!.lineTo(pts[i][0], pts[i][1]);
      ctx!.closePath();
      ctx!.fillStyle = fill;
      ctx!.fill();
      ctx!.strokeStyle = isDark ? 'rgba(139,92,246,0.12)' : 'rgba(100,60,200,0.1)';
      ctx!.lineWidth = 0.5;
      ctx!.stroke();
    }

    let raf = 0, t = 0, lastFrame = 0;

    function frame(timestamp: number) {
      if (document.hidden) return;
      raf = requestAnimationFrame(frame);
      if (timestamp - lastFrame < 33) return;
      lastFrame = timestamp;
      ctx!.clearRect(0, 0, W, H);
      t += 0.007;

      const cells: { col: number; row: number; z: number; cy: number }[] = [];
      for (let col = -8; col <= 8; col++) {
        for (let row = -8; row <= 8; row++) {
          const phase = (col * 0.5 + row * 0.3) + t;
          const z = Math.sin(phase) * 0.55 + 0.15;
          const [, cy] = iso(col, row, z);
          cells.push({ col, row, z, cy });
        }
      }
      cells.sort((a, b) => a.cy - b.cy);

      for (const { col, row, z } of cells) {
        const [sx, sy] = iso(col, row, z);
        if (sx < -IW || sx > W + IW || sy < -IH * 2 || sy > H + IH * 2) continue;
        const mdist = Math.hypot(mouse.current.x - sx, mouse.current.y - sy);
        const lit = Math.max(0, 1 - mdist / 180);

        const topA = isDark ? 0.07 + lit * 0.3 : 0.08 + lit * 0.25;
        const leftA = isDark ? 0.03 + lit * 0.12 : 0.04 + lit * 0.1;
        const rightA = isDark ? 0.015 + lit * 0.08 : 0.02 + lit * 0.07;
        const edgeA = isDark ? 0.09 + lit * 0.4 : 0.1 + lit * 0.3;

        const vr = isDark ? Math.round(139 + lit * (34 - 139)) : Math.round(100 + lit * 60);
        const vg = isDark ? Math.round(92 + lit * (211 - 92)) : Math.round(60 + lit * 140);
        const vb = isDark ? 246 : 200;

        const tl = iso(col, row, z);
        const tr = iso(col + 1, row, z);
        const br = iso(col + 1, row + 1, z);
        const bl = iso(col, row + 1, z);
        const bl0 = iso(col, row + 1, 0);
        const br0 = iso(col + 1, row, 0);

        face([tl, tr, br, bl], `rgba(${vr},${vg},${vb},${topA})`);
        face([bl, br, bl0, bl0], `rgba(${isDark ? '12,10,25' : '200,195,230'},${leftA})`);
        face([tr, br0, br0, br], `rgba(${isDark ? '20,16,38' : '210,205,240'},${rightA})`);

        ctx!.strokeStyle = `rgba(${vr},${vg},${vb},${edgeA})`;
        ctx!.lineWidth = 0.4;
        ctx!.beginPath(); ctx!.moveTo(tl[0], tl[1]); ctx!.lineTo(bl[0], bl[1]); ctx!.stroke();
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
