import type { ReactNode } from 'react';

// The shared "instrument panel" shell for all three detector pages —
// the hex-clipped panel motif from the reference, used here (and ONLY
// here, per the self-check on restraint) since this is the page's single
// most important surface: where the person pastes content and watches it
// get read.

export function ScanConsole({ children, accent = 'violet' }: { children: ReactNode; accent?: 'violet' | 'cyan' | 'magenta' }) {
  const glowMap = {
    violet: 'rgba(139,92,246,0.15)',
    cyan: 'rgba(34,211,238,0.15)',
    magenta: 'rgba(236,72,153,0.15)',
  };
  return (
    <div className="hex-panel relative p-6 md:p-8" style={{ boxShadow: `0 0 60px -20px ${glowMap[accent]}` }}>
      {children}
    </div>
  );
}
