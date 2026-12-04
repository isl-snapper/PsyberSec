import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type CanvasId =
  | 'dot-matrix'
  | 'isometric-prism'
  | 'silk-ribbons'
  | 'horizon-stage'
  | 'contour-blueprint'
  | 'studio-crosshair'
  | 'constellation'
  | 'clean-matte';

export type AppTheme = 'dark' | 'bright';

interface AppearanceState {
  canvas: CanvasId;
  theme: AppTheme;
  setCanvas: (c: CanvasId) => void;
  setTheme: (t: AppTheme) => void;
}

export const useAppearance = create<AppearanceState>()(
  persist(
    (set) => ({
      canvas: 'constellation',
      theme: 'dark',
      setCanvas: (canvas) => set({ canvas }),
      setTheme: (theme) => set({ theme }),
    }),
    { name: 'psyber-appearance' },
  ),
);
