import { type ButtonHTMLAttributes, type ReactNode, forwardRef } from 'react';
import { clsx } from '@/lib/clsx';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'ghost' | 'danger' | 'outline';
  icon?: ReactNode;
  loading?: boolean;
}

// The ONE button implementation in the whole app — every page composes
// from this, so every page inherits its treatment automatically (per the
// heavy-ui rule: build shared primitives with full drama baked in first).

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'primary', icon, loading, className, children, disabled, ...props }, ref) => {
    const base =
      'relative inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 font-display text-sm font-medium transition-all duration-200 overflow-hidden group disabled:opacity-40 disabled:cursor-not-allowed';

    const variants = {
      primary:
        'bg-gradient-to-r from-violet to-violet-dim text-white shadow-[0_0_20px_-4px_rgba(139,92,246,0.6)] hover:shadow-[0_0_28px_-2px_rgba(139,92,246,0.8)] hover:-translate-y-0.5 active:translate-y-0',
      ghost: 'bg-white/[0.03] text-white/80 hover:bg-white/[0.07] border border-white/[0.08]',
      outline:
        'border border-violet/40 text-violet-soft hover:bg-violet/10 hover:border-violet/70',
      danger:
        'bg-gradient-to-r from-danger to-danger-dim text-white shadow-[0_0_20px_-4px_rgba(239,68,68,0.6)] hover:shadow-[0_0_28px_-2px_rgba(239,68,68,0.8)] hover:-translate-y-0.5',
    };

    return (
      <button
        ref={ref}
        className={clsx(base, variants[variant], className)}
        disabled={disabled || loading}
        {...props}
      >
        {/* sheen sweep on hover — cheap, high-perceived-polish */}
        <span className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/15 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
        {loading ? (
          <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
        ) : (
          icon
        )}
        <span className="relative">{children}</span>
      </button>
    );
  },
);
Button.displayName = 'Button';
