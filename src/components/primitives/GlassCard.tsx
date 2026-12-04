import type { HTMLAttributes, ReactNode } from 'react';
import { clsx } from '@/lib/clsx';

interface GlassCardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  tilt?: boolean;
  accent?: 'violet' | 'cyan' | 'danger' | 'none';
}

// Magnetic tilt-on-hover is opt-in (tilt prop) — per the technique library,
// never apply it to dense data surfaces, only to card-like panels.

export function GlassCard({ children, className, tilt, accent = 'violet', ...props }: GlassCardProps) {
  const handleMouseMove = tilt
    ? (e: React.MouseEvent<HTMLDivElement>) => {
        const el = e.currentTarget;
        const rect = el.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width - 0.5;
        const y = (e.clientY - rect.top) / rect.height - 0.5;
        el.style.transform = `perspective(800px) rotateY(${x * 6}deg) rotateX(${-y * 6}deg)`;
      }
    : undefined;

  const handleMouseLeave = tilt
    ? (e: React.MouseEvent<HTMLDivElement>) => {
        e.currentTarget.style.transform = 'perspective(800px) rotateY(0) rotateX(0)';
      }
    : undefined;

  const accentBorder = {
    violet: 'before:via-violet',
    cyan: 'before:via-cyan',
    danger: 'before:via-danger',
    none: 'before:via-transparent',
  }[accent];

  return (
    <div
      className={clsx(
        'glass-panel transition-transform duration-300 ease-out will-change-transform',
        className,
      )}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      {...props}
    >
      {children}
    </div>
  );
}
