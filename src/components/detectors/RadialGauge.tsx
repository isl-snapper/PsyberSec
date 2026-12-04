import { useId } from 'react';
import type { RiskLevel } from '@/lib/theme';
import { riskColor } from '@/lib/theme';

// THE instrument-panel motif borrowed (not copied) from the HUD reference:
// a radial gauge arc, color-coded by risk, with an animated fill-reveal on
// mount. Used as the primary verdict visualization across all three
// detectors in this bundle — shared MECHANISM, but each page still gets
// its own distinct confirmation illustration layered around it (see each
// page's ResultPanel below).

interface RadialGaugeProps {
  riskLevel: RiskLevel;
  size?: number;
}

const RISK_TO_FILL: Record<RiskLevel, number> = {
  safe: 0.15,
  suspicious: 0.55,
  dangerous: 0.92,
};

export function RadialGauge({ riskLevel, size = 120 }: RadialGaugeProps) {
  const id = useId();
  const radius = size / 2 - 10;
  const circumference = 2 * Math.PI * radius;
  const fillRatio = RISK_TO_FILL[riskLevel];
  const color = riskColor(riskLevel);

  const dashOffset = circumference * (1 - fillRatio);

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      style={{ width: size, height: size, '--gauge-start': circumference, '--gauge-end': dashOffset } as React.CSSProperties}
    >
      <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="8" />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke={`url(#gaugeGrad-${id})`}
        strokeWidth="8"
        strokeLinecap="round"
        strokeDasharray={circumference}
        className="gauge-arc"
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
      <defs>
        <linearGradient id={`gaugeGrad-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.5" />
          <stop offset="100%" stopColor={color} />
        </linearGradient>
      </defs>
      <text
        x="50%"
        y="50%"
        textAnchor="middle"
        dominantBaseline="middle"
        className="font-mono text-[0.65rem] uppercase tracking-wider"
        fill={color}
        style={{ fontSize: size * 0.11 }}
      >
        {riskLevel}
      </text>
    </svg>
  );
}
