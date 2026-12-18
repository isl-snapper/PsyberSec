import { useRef } from 'react';

// Cursor-reactive ambient glow, bounded to its parent section — cheap,
// high perceived-interactivity, per the technique library. Fits the
// cyberpunk archetype well (explicitly called out as NOT fitting
// Luxury/Brutalist, which this app is not).

export function CursorGlow() {
  const ref = useRef<HTMLDivElement>(null);

  function handleMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    const el = ref.current;
    if (!el) return;
    const rect = el.parentElement!.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    el.style.background = `radial-gradient(400px circle at ${x}px ${y}px, rgba(139,92,246,0.12), transparent 70%)`;
  }

  return (
    <div
      className="absolute inset-0 z-0"
      onMouseMove={handleMouseMove}
      onMouseLeave={() => {
        if (ref.current) ref.current.style.background = 'transparent';
      }}
    >
      <div ref={ref} className="h-full w-full transition-[background] duration-150" />
    </div>
  );
}
