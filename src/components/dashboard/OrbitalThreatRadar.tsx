import { theme } from '@/lib/theme';

interface OrbitalThreatRadarProps {
  integrity?: number;
  scanning?: boolean;
  threatsNeutralized?: number;
}

const BLIPS = [
  { cx: 148, cy: 62, delay: '0s', color: theme.danger, label: '0x9F' },
  { cx: 74, cy: 138, delay: '0.7s', color: theme.warn, label: '0x3A' },
  { cx: 162, cy: 142, delay: '1.3s', color: theme.cyan, label: '0xC1' },
  { cx: 88, cy: 68, delay: '1.9s', color: theme.magenta, label: '0x7E' },
];

/**
 * Multi-ring counter-rotating orbital HUD & sweeping threat radar.
 * Visualizes local enclave shield integrity and active vector sweeps.
 */
export function OrbitalThreatRadar({
  integrity = 98.4,
  scanning = false,
  threatsNeutralized = 14,
}: OrbitalThreatRadarProps) {
  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - integrity / 100);

  return (
    <div className="relative flex flex-col items-center justify-center">
      {/* Ambient radial halo */}
      <div
        className="pointer-events-none absolute inset-0 rounded-full blur-2xl transition-opacity duration-500"
        style={{
          background: scanning
            ? 'radial-gradient(circle, rgba(236,72,153,0.28), rgba(34,211,238,0.12) 55%, transparent 75%)'
            : 'radial-gradient(circle, rgba(139,92,246,0.22), rgba(34,211,238,0.08) 55%, transparent 75%)',
        }}
      />

      <div className="relative h-56 w-56 sm:h-64 sm:w-64">
        <svg viewBox="0 0 220 220" className="h-full w-full overflow-visible">
          <defs>
            <linearGradient id="radarCone" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={scanning ? theme.magenta : theme.cyan} stopOpacity="0.45" />
              <stop offset="100%" stopColor={theme.violet} stopOpacity="0" />
            </linearGradient>
            <linearGradient id="integrityArc" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={theme.violet} />
              <stop offset="50%" stopColor={theme.cyan} />
              <stop offset="100%" stopColor={theme.magenta} />
            </linearGradient>
          </defs>

          {/* Outer tactical degree ticks */}
          <g className="orbit-ring-slow" style={{ transformOrigin: '110px 110px' }}>
            <circle
              cx="110"
              cy="110"
              r="102"
              fill="none"
              stroke="rgba(34,211,238,0.22)"
              strokeWidth="1"
              strokeDasharray="2 6"
            />
            <circle
              cx="110"
              cy="110"
              r="95"
              fill="none"
              stroke="rgba(139,92,246,0.35)"
              strokeWidth="1.5"
              strokeDasharray="24 12 6 12"
            />
          </g>

          {/* Counter-rotating inner orbital ring */}
          <g className="orbit-ring" style={{ transformOrigin: '110px 110px' }}>
            <circle
              cx="110"
              cy="110"
              r="82"
              fill="none"
              stroke="rgba(236,72,153,0.3)"
              strokeWidth="1.2"
              strokeDasharray="14 8 3 8"
            />
            {/* Orbital nodes */}
            <circle cx="110" cy="28" r="2.5" fill={theme.cyan} />
            <circle cx="192" cy="110" r="2" fill={theme.magenta} />
            <circle cx="110" cy="192" r="2.5" fill={theme.violetSoft} />
          </g>

          {/* Crosshair & concentric range rings */}
          <circle cx="110" cy="110" r="46" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
          <circle cx="110" cy="110" r="24" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
          <line x1="110" y1="14" x2="110" y2="206" stroke="rgba(255,255,255,0.06)" strokeWidth="1" strokeDasharray="3 3" />
          <line x1="14" y1="110" x2="206" y2="110" stroke="rgba(255,255,255,0.06)" strokeWidth="1" strokeDasharray="3 3" />

          {/* Sweeping radar wedge */}
          <g
            className="radar-sweep"
            style={{
              transformOrigin: '110px 110px',
              animationDuration: scanning ? '0.9s' : '2.6s',
            }}
          >
            <path
              d="M110 110 L110 28 A82 82 0 0 1 181 69 Z"
              fill="url(#radarCone)"
            />
            <line
              x1="110"
              y1="110"
              x2="110"
              y2="28"
              stroke={scanning ? theme.magenta : theme.cyan}
              strokeWidth="1.5"
              strokeOpacity="0.85"
            />
          </g>

          {/* Shield integrity progress arc */}
          <circle
            cx="110"
            cy="110"
            r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.06)"
            strokeWidth="5"
          />
          <circle
            cx="110"
            cy="110"
            r={radius}
            fill="none"
            stroke="url(#integrityArc)"
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            transform="rotate(-90 110 110)"
            className="transition-all duration-700"
          />

          {/* Pulsing threat blips */}
          {BLIPS.map((blip) => (
            <g key={blip.label}>
              <circle
                cx={blip.cx}
                cy={blip.cy}
                r="6"
                fill="none"
                stroke={blip.color}
                strokeWidth="1"
                className="pulse-ring-out"
                style={{ transformOrigin: `${blip.cx}px ${blip.cy}px`, animationDelay: blip.delay }}
              />
              <circle cx={blip.cx} cy={blip.cy} r="2.5" fill={blip.color} />
              <text
                x={blip.cx + 6}
                y={blip.cy - 4}
                fill={blip.color}
                fontSize="7"
                fontFamily="JetBrains Mono, monospace"
                opacity="0.8"
              >
                {blip.label}
              </text>
            </g>
          ))}
        </svg>

        {/* Center core readout */}
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="font-mono text-[0.58rem] uppercase tracking-[0.22em] text-cyan/80">
            {scanning ? 'SWEEPING' : 'ENCLAVE'}
          </span>
          <span className="tabular font-display text-2xl font-bold tracking-tight text-white">
            {integrity.toFixed(1)}%
          </span>
          <span className="mt-0.5 rounded bg-violet/20 px-1.5 py-0.5 font-mono text-[0.55rem] uppercase tracking-widest text-violet-soft">
            {threatsNeutralized} BLOCKED
          </span>
        </div>
      </div>

      {/* Bottom tactical micro-caption */}
      <div className="mt-2 flex items-center gap-3 font-mono text-[0.65rem] uppercase tracking-widest text-white/40">
        <span className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-cyan" />
          DEFCON-4
        </span>
        <span className="text-white/15">|</span>
        <span>0ms CLOUD LEAK</span>
      </div>
    </div>
  );
}
