import type { ReactNode } from 'react';
import { CyberBackground, type CyberAccent } from './CyberBackground';

interface PsyberSurfaceProps {
  accent: CyberAccent;
  children: ReactNode;
}

const GLOW: Record<CyberAccent, string> = {
  violet: 'rgba(139,92,246,0.10)',
  cyan: 'rgba(34,211,238,0.10)',
  magenta: 'rgba(236,72,153,0.10)',
};

// Shared page shell: canvas background + ambient glow + scanline texture +
// the keyframes every page's entrance/loading/success animations use.
// Mount once per page; this is the "dramatic primitive" every page composes.
export function PsyberSurface({ accent, children }: PsyberSurfaceProps) {
  return (
    <div className="relative isolate min-h-full overflow-hidden">
      <CyberBackground accent={accent} />
      <div
        className="pointer-events-none absolute inset-0"
        style={{ background: `radial-gradient(ellipse at top, ${GLOW[accent]}, transparent 60%)` }}
      />
      <div className="pointer-events-none absolute inset-0 opacity-[0.04] [background-image:repeating-linear-gradient(to_bottom,rgba(255,255,255,0.6)_0px,rgba(255,255,255,0.6)_1px,transparent_1px,transparent_3px)]" />

      <style>{`
        @keyframes glitch-in {
          0% { opacity: 0; transform: translate3d(-6px,0,0); filter: blur(2px); clip-path: inset(0 0 60% 0); }
          12% { opacity: 1; transform: translate3d(4px,0,0); clip-path: inset(30% 0 10% 0); }
          24% { transform: translate3d(-3px,0,0); clip-path: inset(0 0 0 0); }
          100% { opacity: 1; transform: translate3d(0,0,0); filter: blur(0); clip-path: inset(0 0 0 0); }
        }
        .anim-glitch-in { animation: glitch-in 0.6s cubic-bezier(.2,.9,.2,1) both; }

        @keyframes hud-rise {
          from { opacity: 0; transform: translateY(14px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .anim-hud-rise { animation: hud-rise 0.5s ease-out both; }

        @keyframes sweep-ring {
          from { transform: scale(0.6); opacity: 0.8; }
          to { transform: scale(2.2); opacity: 0; }
        }
        .anim-sweep-ring { animation: sweep-ring 1.6s cubic-bezier(.2,.6,.2,1) infinite; }

        @keyframes caret-blink { 50% { opacity: 0; } }
        .anim-caret { animation: caret-blink 1s step-end infinite; }

        @media (prefers-reduced-motion: reduce) {
          .anim-glitch-in, .anim-hud-rise, .anim-sweep-ring, .anim-caret { animation: none !important; }
        }
      `}</style>

      <div className="relative z-10 min-h-full">{children}</div>
    </div>
  );
}
