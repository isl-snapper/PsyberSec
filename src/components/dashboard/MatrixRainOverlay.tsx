import { useEffect, useRef } from 'react';
import { theme } from '@/lib/theme';
import { useAppearance } from '@/lib/appearance-store';

const GLYPHS = '0123456789ABCDEFΨΩλΣ░▒▓';

export function MatrixRainOverlay() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const appTheme = useAppearance((state) => state.theme);

  useEffect(() => {
    if (appTheme === 'bright') return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const fontSize = 12;
    let width = (canvas.width = canvas.offsetWidth);
    let height = (canvas.height = canvas.offsetHeight);
    let columns = Math.max(1, Math.floor(width / 22));
    let drops = Array.from({ length: columns }, () => Math.random() * -20);

    let raf = 0;
    let last = 0;

    function draw(ts: number) {
      raf = requestAnimationFrame(draw);
      if (ts - last < 70) return; // ~14fps for subtle hacker ambience without burning CPU
      last = ts;
      if (!ctx || !canvas) return;

      ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
      ctx.fillRect(0, 0, width, height);

      ctx.font = `${fontSize}px "JetBrains Mono", monospace`;

      for (let i = 0; i < drops.length; i++) {
        const char = GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
        const x = i * 22;
        const y = drops[i] * fontSize;

        ctx.fillStyle = i % 5 === 0 ? theme.cyan : theme.violetSoft;
        ctx.globalAlpha = i % 5 === 0 ? 0.35 : 0.2;
        ctx.fillText(char, x, y);
        ctx.globalAlpha = 1;

        if (y > height && Math.random() > 0.975) {
          drops[i] = 0;
        }
        drops[i] += 1;
      }
    }

    raf = requestAnimationFrame(draw);

    const onResize = () => {
      width = canvas.width = canvas.offsetWidth;
      height = canvas.height = canvas.offsetHeight;
      columns = Math.max(1, Math.floor(width / 22));
      drops = Array.from({ length: columns }, () => Math.random() * -20);
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
    };
  }, [appTheme]);

  if (appTheme === 'bright') return null;

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 h-full w-full opacity-45"
      aria-hidden
    />
  );
}
