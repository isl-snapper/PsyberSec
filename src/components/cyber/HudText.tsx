import { useEffect, useState } from 'react';

interface HudTextProps {
  text: string;
  speed?: number;
  className?: string;
}

// Typewriter reveal for variable-length HUD eyebrow text, driven by a JS
// interval rather than fixed per-char CSS delays (per-char CSS delays only
// work for fixed-length strings).
export function HudText({ text, speed = 18, className }: HudTextProps) {
  const [shown, setShown] = useState(text);

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      setShown(text);
      return;
    }
    setShown('');
    let i = 0;
    const id = setInterval(() => {
      i += 1;
      setShown(text.slice(0, i));
      if (i >= text.length) clearInterval(id);
    }, speed);
    return () => clearInterval(id);
  }, [text, speed]);

  return (
    <span className={className}>
      {shown}
      <span className="anim-caret">▌</span>
    </span>
  );
}
