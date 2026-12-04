import { useRef, useEffect } from 'react';
import type { CanvasId, AppTheme } from '@/lib/appearance-store';
import { DotMatrixCanvas } from '@/components/canvas/DotMatrixCanvas';
import { IsometricPrismCanvas } from '@/components/canvas/IsometricPrismCanvas';
import { SilkRibbonsCanvas } from '@/components/canvas/SilkRibbonsCanvas';
import { HorizonStageCanvas } from '@/components/canvas/HorizonStageCanvas';
import { ContourBlueprintCanvas } from '@/components/canvas/ContourBlueprintCanvas';
import { StudioCrosshairCanvas } from '@/components/canvas/StudioCrosshairCanvas';
import { ConstellationCanvas } from '@/components/canvas/ConstellationCanvas';

function ThumbCanvas({ id, theme }: { id: CanvasId; theme: AppTheme }) {
  switch (id) {
    case 'dot-matrix':        return <DotMatrixCanvas theme={theme} />;
    case 'isometric-prism':   return <IsometricPrismCanvas theme={theme} />;
    case 'silk-ribbons':      return <SilkRibbonsCanvas theme={theme} />;
    case 'horizon-stage':     return <HorizonStageCanvas theme={theme} />;
    case 'contour-blueprint': return <ContourBlueprintCanvas theme={theme} />;
    case 'studio-crosshair':  return <StudioCrosshairCanvas theme={theme} />;
    case 'constellation':     return <ConstellationCanvas theme={theme} />;
    case 'clean-matte':       return null;
  }
}

export const CANVAS_OPTIONS: { id: CanvasId; label: string; desc: string }[] = [
  { id: 'dot-matrix',        label: 'Dot Matrix',        desc: 'Interactive dot field that responds to your cursor' },
  { id: 'contour-blueprint', label: 'Contour Blueprint',  desc: 'Sonar rings and blueprint grid anchored to your cursor' },
  { id: 'isometric-prism',   label: 'Isometric Prism',   desc: 'Interactive 30° architectural lattice with illuminated facets' },
  { id: 'studio-crosshair',  label: 'Studio Crosshair',  desc: 'Precision Swiss registration marks that orient near your cursor' },
  { id: 'silk-ribbons',      label: 'Silk Ribbons',       desc: 'Flowing translucent aurora waves tuned to your mouse' },
  { id: 'constellation',     label: 'Constellation',      desc: 'Orbital arcs and geometric nodes linked by hairlines' },
  { id: 'horizon-stage',     label: 'Horizon Stage',      desc: 'Volumetric overhead light shafts over a 3D perspective floor' },
  { id: 'clean-matte',       label: 'Clean Matte',        desc: 'Still, distraction-free solid canvas' },
];

export function CanvasThumbnail({
  id,
  theme,
  selected,
  onClick,
}: {
  id: CanvasId;
  theme: AppTheme;
  selected: boolean;
  onClick: () => void;
}) {
  const opt = CANVAS_OPTIONS.find((o) => o.id === id)!;

  return (
    <button
      type="button"
      onClick={onClick}
      className={`group relative flex items-center gap-3 overflow-hidden rounded-2xl border p-4 text-left transition-all duration-200 ${
        selected
          ? 'border-violet/60 bg-violet/10 shadow-[0_0_22px_-6px_rgba(139,92,246,0.55)]'
          : 'border-white/[0.07] bg-white/[0.02] hover:border-violet/30 hover:bg-white/[0.04]'
      }`}
    >
      {/* Live mini-canvas thumbnail */}
      <div
        className={`relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border ${
          theme === 'bright'
            ? 'border-slate-900/15 bg-[#e4e7f0]'
            : 'border-white/[0.1] bg-black'
        }`}
      >
        {id === 'clean-matte' ? (
          <div
            className={`h-full w-full ${
              theme === 'bright'
                ? 'bg-gradient-to-br from-[#e4e7f0] to-[#d6dae8]'
                : 'bg-black'
            }`}
          />
        ) : selected ? (
          <ThumbCanvas id={id} theme={theme} />
        ) : (
          <div
            className={`h-full w-full ${
              theme === 'bright'
                ? 'bg-[radial-gradient(ellipse_at_35%_35%,rgba(100,60,200,0.18),transparent_70%)]'
                : 'bg-[radial-gradient(ellipse_at_35%_35%,rgba(139,92,246,0.24),transparent_70%)]'
            }`}
          />
        )}
        {selected && (
          <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-violet/25">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <circle cx="7" cy="7" r="6.5" stroke="white" strokeWidth="1" />
              <path d="M4 7l2 2 4-4" stroke="white" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        )}
      </div>

      {/* Label + description */}
      <div className="min-w-0 flex-1">
        <p className={`text-sm font-semibold tracking-tight ${selected ? 'text-white' : 'text-white/85'}`}>
          {opt.label}
        </p>
        <p className="mt-0.5 text-xs leading-snug text-white/45">{opt.desc}</p>
      </div>
    </button>
  );
}
