import { useAppearance, type CanvasId, type AppTheme } from '@/lib/appearance-store';
import { DotMatrixCanvas } from './DotMatrixCanvas';
import { IsometricPrismCanvas } from './IsometricPrismCanvas';
import { SilkRibbonsCanvas } from './SilkRibbonsCanvas';
import { HorizonStageCanvas } from './HorizonStageCanvas';
import { ContourBlueprintCanvas } from './ContourBlueprintCanvas';
import { StudioCrosshairCanvas } from './StudioCrosshairCanvas';
import { ConstellationCanvas } from './ConstellationCanvas';
import { CleanMatteCanvas } from './CleanMatteCanvas';

function CanvasSwitch({ canvas, theme }: { canvas: CanvasId; theme: AppTheme }) {
  switch (canvas) {
    case 'dot-matrix':        return <DotMatrixCanvas theme={theme} />;
    case 'isometric-prism':   return <IsometricPrismCanvas theme={theme} />;
    case 'silk-ribbons':      return <SilkRibbonsCanvas theme={theme} />;
    case 'horizon-stage':     return <HorizonStageCanvas theme={theme} />;
    case 'contour-blueprint': return <ContourBlueprintCanvas theme={theme} />;
    case 'studio-crosshair':  return <StudioCrosshairCanvas theme={theme} />;
    case 'constellation':     return <ConstellationCanvas theme={theme} />;
    case 'clean-matte':       return <CleanMatteCanvas />;
  }
}

/**
 * GlobalCanvas — mounted once inside AppShell, sits fixed behind all pages.
 * Reads the user's canvas + theme choice from the appearance store.
 * opacity tuned per theme: bright mode is lighter so canvas doesn't mud text.
 */
export function GlobalCanvas() {
  const { canvas, theme } = useAppearance();

  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 opacity-100 transition-opacity duration-500"
      aria-hidden
    >
      <CanvasSwitch canvas={canvas} theme={theme} />
    </div>
  );
}
