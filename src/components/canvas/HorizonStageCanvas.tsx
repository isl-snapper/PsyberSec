import { useEffect, useRef } from 'react';
import type { AppTheme } from '@/lib/appearance-store';

/**
 * HorizonStage — 3D perspective grid floor receding to a glowing vanishing
 * point, with volumetric overhead light shafts that slowly sweep and drift.
 * Mouse X shifts the vanishing point for a dramatic parallax lean.
 */
export function HorizonStageCanvas({ theme }: { theme: AppTheme }) {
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

    let raf = 0, t = 0, lastFrame = 0;

    function frame(timestamp: number) {
      if (document.hidden) return;
      raf = requestAnimationFrame(frame);
      if (timestamp - lastFrame < 33) return;
      lastFrame = timestamp;
      ctx!.clearRect(0, 0, W, H);
      t += 0.01;

      const vpX = W * (0.28 + mouse.current.x * 0.44);
      const horizon = H * 0.52;
      const gc = isDark ? '139,92,246' : '100,60,200';
      const gc2 = isDark ? '34,211,238' : '60,160,210';

      // Vertical perspective lines
      for (let i = 0; i <= 20; i++) {
        const x = (i / 20) * W;
        ctx!.beginPath(); ctx!.moveTo(x, H); ctx!.lineTo(vpX + (x - vpX) * 0.01, horizon);
        ctx!.strokeStyle = `rgba(${gc},${isDark ? 0.13 : 0.09})`;
        ctx!.lineWidth = 0.75; ctx!.stroke();
      }
      // Horizontal grid lines (perspective-spaced)
      for (let j = 0; j <= 12; j++) {
        const p = j / 12, eased = p * p;
        const y = horizon + (H - horizon) * eased;
        const xl = vpX - (vpX) * eased, xr = vpX + (W - vpX) * eased;
        ctx!.beginPath(); ctx!.moveTo(xl, y); ctx!.lineTo(xr, y);
        ctx!.strokeStyle = `rgba(${gc},${isDark ? 0.07 + eased * 0.11 : 0.05 + eased * 0.08})`;
        ctx!.lineWidth = 0.6; ctx!.stroke();
      }

      // Horizon glow
      const hg = ctx!.createRadialGradient(vpX, horizon, 0, vpX, horizon, W * 0.6);
      hg.addColorStop(0, `rgba(${gc},${isDark ? 0.2 : 0.14})`);
      hg.addColorStop(0.4, `rgba(${gc2},${isDark ? 0.07 : 0.05})`);
      hg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx!.fillStyle = hg; ctx!.fillRect(0, 0, W, H);

      // Light shafts
      for (let s = 0; s < 4; s++) {
        const shift = mouse.current.x * 0.28 - 0.14;
        const baseX = ((s + 0.5 + shift) / 4) * W;
        const swayX = baseX + Math.sin(t * 0.45 + s * 1.3) * W * 0.035;
        const phase = t * 0.4 + s * 0.75;
        const shaftA = (isDark ? 0.045 : 0.032) * (0.55 + Math.sin(phase) * 0.45);

        const sg = ctx!.createLinearGradient(0, 0, 0, horizon);
        sg.addColorStop(0, `rgba(${gc},${shaftA * 1.6})`);
        sg.addColorStop(0.55, `rgba(${gc2},${shaftA})`);
        sg.addColorStop(1, 'rgba(0,0,0,0)');

        const topW = W * 0.08, botW = W * 0.22;
        ctx!.beginPath();
        ctx!.moveTo(swayX - topW / 2, 0); ctx!.lineTo(swayX + topW / 2, 0);
        ctx!.lineTo(swayX + botW / 2, horizon); ctx!.lineTo(swayX - botW / 2, horizon);
        ctx!.closePath();
        ctx!.fillStyle = sg; ctx!.fill();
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
