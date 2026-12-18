import { Activity } from 'lucide-react';
import { theme } from '@/lib/theme';

const VECTORS = [
  { label: 'Phishing & Scam SMS', pct: 42, count: 6, gradient: 'from-magenta to-violet' },
  { label: 'Code Injection / AST', pct: 28, count: 4, gradient: 'from-cyan to-violet' },
  { label: 'Fraudulent Job Offers', pct: 18, count: 3, gradient: 'from-violet to-magenta' },
  { label: 'File & Wi-Fi Probes', pct: 12, count: 1, gradient: 'from-cyan-soft to-cyan-dim' },
];

const EQ_DELAYS = ['0s', '0.18s', '0.35s', '0.12s', '0.48s', '0.26s', '0.08s', '0.42s', '0.22s', '0.31s', '0.15s', '0.52s'];

export function ThreatWaveformPanel() {
  return (
    <div className="relative flex h-full flex-col justify-between py-3">
      {/* Header + Equalizer */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-magenta" />
            <span className="font-mono text-[0.68rem] uppercase tracking-[0.18em] text-white/70">
              Neural Entropy &amp; Vectors
            </span>
          </div>
          {/* Live mini equalizer */}
          <div className="flex h-4 items-end gap-0.5" aria-hidden>
            {EQ_DELAYS.map((delay, i) => (
              <span
                key={i}
                className="eq-bar w-1 rounded-full bg-gradient-to-t from-violet to-cyan"
                style={{ height: '100%', animationDelay: delay }}
              />
            ))}
          </div>
        </div>

        {/* SVG Oscilloscope Pulse */}
        <div className="relative mb-4 overflow-hidden py-2.5">
          <svg viewBox="0 0 320 56" className="h-12 w-full overflow-visible" preserveAspectRatio="none">
            <defs>
              <linearGradient id="waveGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor={theme.violet} />
                <stop offset="50%" stopColor={theme.cyan} />
                <stop offset="100%" stopColor={theme.magenta} />
              </linearGradient>
            </defs>
            {/* Baseline */}
            <line x1="0" y1="28" x2="320" y2="28" stroke="rgba(255,255,255,0.06)" strokeDasharray="3 4" />
            {/* Animated neural waveform */}
            <path
              d="M0 28 L34 28 L44 14 L52 44 L60 8 L70 48 L78 28 L120 28 L130 18 L138 38 L146 28 L195 28 L205 10 L214 46 L224 16 L232 28 L272 28 L280 20 L288 36 L296 28 L320 28"
              fill="none"
              stroke="url(#waveGrad)"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="synapse-line"
              style={{ strokeDasharray: '10 4', animationDuration: '2.2s' }}
            />
          </svg>
          <div className="mt-1 flex justify-between font-mono text-[0.58rem] uppercase tracking-wider text-white/30">
            <span>CH-01 // HEURISTIC</span>
            <span className="text-cyan/70">SNR 48.2 dB</span>
          </div>
        </div>
      </div>

      {/* Vector Breakdown Bars */}
      <div className="space-y-3">
        {VECTORS.map((v) => (
          <div key={v.label}>
            <div className="mb-1 flex items-center justify-between font-mono text-[0.68rem]">
              <span className="text-white/75">{v.label}</span>
              <span className="tabular text-white/45">
                {v.count} <span className="text-white/25">({v.pct}%)</span>
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
              <div
                className={`h-full rounded-full bg-gradient-to-r ${v.gradient} shadow-[0_0_12px_rgba(34,211,238,0.4)] transition-all duration-700`}
                style={{ width: `${v.pct}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
