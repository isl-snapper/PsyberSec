import type { HTMLAttributes, ReactNode } from 'react';
import { clsx } from '@/lib/clsx';
import type { RiskLevel } from '@/lib/theme';

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  children: ReactNode;
  tone?: RiskLevel | 'neutral' | 'violet';
}

const TONE_CLASSES: Record<string, string> = {
  safe: 'bg-cyan/10 text-cyan border-cyan/30',
  suspicious: 'bg-warn/10 text-warn border-warn/30',
  dangerous: 'bg-danger/10 text-danger border-danger/30',
  neutral: 'bg-white/5 text-white/60 border-white/10',
  violet: 'bg-violet/10 text-violet-soft border-violet/30',
};

export function Badge({ children, tone = 'neutral', className, ...props }: BadgeProps) {
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[0.68rem] uppercase tracking-wider',
        TONE_CLASSES[tone],
        className,
      )}
      {...props}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {children}
    </span>
  );
}
