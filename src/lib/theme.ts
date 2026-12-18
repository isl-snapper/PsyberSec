// SINGLE SOURCE OF TRUTH for any color that must exist as both a CSS value
// and a raw JS/TS value (canvas/SVG contexts can't read CSS custom
// properties at runtime). Per heavy-ui's mistake #4: never hand-type the
// same hex twice — derive from here instead.
//
// Bundle 2 adds magenta as a co-equal third accent, inspired by the
// instrument-panel reference studied for this bundle (dense radial gauges,
// magenta/blue duotone) — used for the "scan in progress" / psychic-read
// motif specifically, kept distinct from cyan (data/safe) and reserved
// danger red (verdicts only).

export const theme = {
  void: '#000000',
  surface: '#050505',
  surfaceRaised: '#0a0a0a',
  violet: '#8b5cf6',
  violetSoft: '#a78bfa',
  violetDim: '#6d28d9',
  cyan: '#22d3ee',
  cyanSoft: '#67e8f9',
  cyanDim: '#0e7490',
  magenta: '#ec4899',
  magentaSoft: '#f472b6',
  magentaDim: '#9d174d',
  danger: '#ef4444',
  dangerSoft: '#f87171',
  warn: '#f59e0b',
  textPrimary: '#e4e4ec',
  textMuted: 'rgba(228,228,236,0.55)',
} as const;

export type RiskLevel = 'safe' | 'suspicious' | 'dangerous';

export function riskColor(level: RiskLevel): string {
  switch (level) {
    case 'safe':
      return theme.cyan;
    case 'suspicious':
      return theme.warn;
    case 'dangerous':
      return theme.danger;
  }
}

export function riskGlow(level: RiskLevel): string {
  switch (level) {
    case 'safe':
      return 'rgba(34,211,238,0.35)';
    case 'suspicious':
      return 'rgba(245,158,11,0.35)';
    case 'dangerous':
      return 'rgba(239,68,68,0.4)';
  }
}
