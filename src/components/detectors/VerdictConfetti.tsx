import { useEffect, useRef } from 'react';
import type { RiskLevel } from '@/lib/theme';
import { riskColor } from '@/lib/theme';

// Distinct per-verdict confirmation burst — per heavy-ui's hard rule, this
// must NEVER be reused identically across unrelated actions. This burst is
// specifically for "a scan just completed" across the three detector
// pages in THIS bundle (they share a domain — reading text and verdicting
// it — so one burst mechanism themed by risk color is coherent here,
// unlike reusing it for an unrelated domain like file-safety in Bundle 3,
// which will get its own distinct motif).

export function VerdictConfetti({ riskLevel, trigger }: { riskLevel: RiskLevel; trigger: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (trigger === 0) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = canvas.offsetWidth * devicePixelRatio;
    canvas.height = canvas.offsetHeight * devicePixelRatio;
    ctx.scale(devicePixelRatio, devicePixelRatio);

    const color = riskColor(riskLevel);
    const particles = Array.from({ length: 24 }, () => {
      const angle = Math.random() * Math.PI * 2;
      const speed = 2 + Math.random() * 3;
      return {
        x: canvas.offsetWidth / 2,
        y: canvas.offsetHeight / 2,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1,
      };
    });

    let raf: number;
    function frame() {
      if (!ctx || !canvas) return;
      ctx.clearRect(0, 0, canvas.offsetWidth, canvas.offsetHeight);
      let alive = false;
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.08;
        p.life -= 0.018;
        if (p.life > 0) {
          alive = true;
          ctx.globalAlpha = p.life;
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      if (alive) raf = requestAnimationFrame(frame);
    }
    frame();
    return () => cancelAnimationFrame(raf);
  }, [trigger, riskLevel]);

  return <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 h-full w-full" />;
}
