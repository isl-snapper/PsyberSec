import { createElement, isValidElement, type ElementType, type ReactNode } from 'react';
import { clsx } from '@/lib/clsx';

interface EmptyStateProps {
  icon?: ReactNode | ElementType<{ className?: string }>;
  title?: string;
  description?: string;
  action?: ReactNode;
  children?: ReactNode;
  className?: string;
}

// Real, specific empty states — per heavy-ui's rule that tables/lists must
// get the same care as headers, not a generic "no data" icon-and-text box.

export function EmptyState({ icon, title, description, action, children, className }: EmptyStateProps) {
  const isIconComponent =
    typeof icon === 'function' ||
    (typeof icon === 'object' && icon !== null && !isValidElement(icon) && '$$typeof' in icon);
  const iconContent = isIconComponent
    ? createElement(icon as ElementType<{ className?: string }>, { className: 'h-6 w-6' })
    : (icon as ReactNode);
  return (
    <div className={clsx('flex flex-col items-center justify-center gap-4 rounded-2xl border border-dashed border-white/10 px-8 py-16 text-center', className)}>
      <div className="relative">
        <div className="absolute inset-0 -z-10 animate-pulse rounded-full bg-violet/20 blur-xl" />
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.03] text-violet-soft">
          {iconContent}
        </div>
      </div>
      <div className="space-y-1">
        {title && <p className="font-display text-base font-medium text-white/90">{title}</p>}
        {description && <p className="max-w-sm text-sm text-white/45">{description}</p>}
        {children && <p className="max-w-sm text-sm text-white/45">{children}</p>}
      </div>
      {action}
    </div>
  );
}
