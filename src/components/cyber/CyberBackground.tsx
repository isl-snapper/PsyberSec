import { useEffect, useRef } from 'react';

export type CyberAccent = 'violet' | 'cyan' | 'magenta';

const ACCENT_RGB: Record<CyberAccent, string> = {
  violet: '139,92,246',
  cyan: '34,211,238',
  magenta: '236,72,153',
};

interface CyberBackgroundProps {
  accent: CyberAccent;
  density?: number;
}

// Hand-rolled canvas background: drifting particle network + scrolling
// grid + a soft scan-line sweep. No charting/animation library — this is
// exactly the kind of thing the project is fine hand-rolling in canvas.
export function CyberBackground({ accent, density = 46 }: CyberBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rgb = ACCENT_RGB[accent];
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let raf = 0;
    let w = 0;
    let h = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const nodes: { x: number; y: number; vx: number; vy: number }[] = [];

    function resize() {
      w = canvas!.clientWidth;
      h = canvas!.clientHeight;
      canvas!.width = w * dpr;
      canvas!.height = h * dpr;
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);

      nodes.length = 0;
      const count = Math.max(16, Math.round((w * h) / (20000 - density * 150)));
      for (let i = 0; i < count; i++) {
        nodes.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * 0.18,
          vy: (Math.random() - 0.5) * 0.18,
        });
      }
    }

    let t = 0;

    function frame() {
      t += 1;
      ctx!.clearRect(0, 0, w, h);

      // scrolling grid
      ctx!.strokeStyle = `rgba(${rgb},0.05)`;
      ctx!.lineWidth = 1;
      const gap = 64;
      const offset = reduceMotion ? 0 : (t * 0.15) % gap;
      for (let x = -gap; x < w + gap; x += gap) {
        ctx!.beginPath();
        ctx!.moveTo(x + offset, 0);
        ctx!.lineTo(x + offset, h);
        ctx!.stroke();
      }
      for (let y = -gap; y < h + gap; y += gap) {
        ctx!.beginPath();
        ctx!.moveTo(0, y + offset * 0.6);
        ctx!.lineTo(w, y + offset * 0.6);
        ctx!.stroke();
      }

      // particle network
      for (const n of nodes) {
        if (!reduceMotion) {
          n.x += n.vx;
          n.y += n.vy;
          if (n.x < 0 || n.x > w) n.vx *= -1;
          if (n.y < 0 || n.y > h) n.vy *= -1;
        }
      }
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i];
          const b = nodes[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 140) {
            ctx!.strokeStyle = `rgba(${rgb},${0.09 * (1 - dist / 140)})`;
            ctx!.beginPath();
            ctx!.moveTo(a.x, a.y);
            ctx!.lineTo(b.x, b.y);
            ctx!.stroke();
          }
        }
        ctx!.fillStyle = `rgba(${rgb},0.55)`;
        ctx!.beginPath();
        ctx!.arc(nodes[i].x, nodes[i].y, 1.4, 0, Math.PI * 2);
        ctx!.fill();
      }

      // scan sweep
      const sweepY = reduceMotion ? h * 0.3 : ((t * 1.1) % (h + 240)) - 120;
      const grad = ctx!.createLinearGradient(0, sweepY - 60, 0, sweepY + 60);
      grad.addColorStop(0, `rgba(${rgb},0)`);
      grad.addColorStop(0.5, `rgba(${rgb},0.07)`);
      grad.addColorStop(1, `rgba(${rgb},0)`);
      ctx!.fillStyle = grad;
      ctx!.fillRect(0, sweepY - 60, w, 120);

      if (!reduceMotion) raf = requestAnimationFrame(frame);
    }

    resize();
    frame();

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [accent, density]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}
