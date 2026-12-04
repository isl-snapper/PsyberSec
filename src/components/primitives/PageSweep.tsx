import { useEffect } from 'react';

export function PageSweep({ accentFrom = '#8b5cf6', accentTo = '#22d3ee' }: { accentFrom?: string; accentTo?: string }) {
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--page-enter-accent', accentFrom);
    root.style.setProperty('--page-enter-accent-soft', accentTo);
    root.classList.add('page-carve-in');

    const timer = window.setTimeout(() => {
      root.classList.remove('page-carve-in');
      root.style.removeProperty('--page-enter-accent');
      root.style.removeProperty('--page-enter-accent-soft');
    }, 1350);

    return () => {
      window.clearTimeout(timer);
      root.classList.remove('page-carve-in');
      root.style.removeProperty('--page-enter-accent');
      root.style.removeProperty('--page-enter-accent-soft');
    };
  }, [accentFrom, accentTo]);

  return null;
}
