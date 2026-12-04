import { useEffect, useMemo, useRef, useState } from 'react';

export type GaugePhase = 'idle' | 'running' | 'settling' | 'locked';

interface SpeedometerGaugeProps {
  phase: GaugePhase;
  /** Accurate measured download speed (Mbps), available once the backend responds. */
  targetMbps: number | null;
  /** Called once the needle has damped onto `targetMbps` after `phase === 'settling'`. */
  onSettled?: () => void;
}

// Non-linear race-car scale stops (Mbps) evenly spaced across the 260° dial
// so both ~20 Mbps and ~500+ Mbps connections sweep dramatically and accurately.
const SCALE_STOPS = [0, 10, 25, 50, 100, 200, 350, 500, 1000] as const;
const START_ANGLE = -130; // degrees (0° = 12 o'clock)
const END_ANGLE = 130;
const SWEEP_ANGLE = END_ANGLE - START_ANGLE; // 260°
const CX = 180;
const CY = 172;
const TRACK_RADIUS = 124;
const NEEDLE_LENGTH = 108;
const SHIFT_LIGHT_COUNT = 13;

function speedToRatio(mbps: number): number {
  const clamped = Math.max(0, mbps);
  const lastIdx = SCALE_STOPS.length - 1;
  if (clamped >= SCALE_STOPS[lastIdx]) return 1;

  for (let i = 0; i < lastIdx; i++) {
    const low = SCALE_STOPS[i];
    const high = SCALE_STOPS[i + 1];
    if (clamped <= high) {
      const localT = (clamped - low) / (high - low);
      return (i + localT) / lastIdx;
    }
  }
  return 1;
}

function speedToAngle(mbps: number): number {
  return START_ANGLE + speedToRatio(mbps) * SWEEP_ANGLE;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArc(cx: number, cy: number, r: number, startDeg: number, endDeg: number): string {
  if (endDeg - startDeg <= 0.01) return '';
  const start = polarToCartesian(cx, cy, r, startDeg);
  const end = polarToCartesian(cx, cy, r, endDeg);
  const largeArc = endDeg - startDeg > 180 ? 1 : 0;
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

function formatStopLabel(stop: number): string {
  return stop >= 1000 ? '1G' : String(stop);
}

function getProbeStageLabel(elapsedSec: number): string {
  if (elapsedSec < 0.9) return 'LATENCY PROBE';
  if (elapsedSec < 4.5) return 'DOWNLOAD STREAM';
  return 'UPLOAD & SYNC';
}

export function SpeedometerGauge({ phase, targetMbps, onSettled }: SpeedometerGaugeProps) {
  const [displayMbps, setDisplayMbps] = useState(0);
  const [peakMbps, setPeakMbps] = useState(0);
  const [stageLabel, setStageLabel] = useState('STANDBY');
  const stageLabelRef = useRef('STANDBY');

  const physicsRef = useRef({
    value: 0,
    velocity: 0,
    startTime: 0,
    settleStartTime: 0,
    settleOrigin: 0,
    settledNotified: false,
  });

  const onSettledRef = useRef(onSettled);
  onSettledRef.current = onSettled;

  // Reset peak when a fresh run begins
  useEffect(() => {
    if (phase === 'running') {
      physicsRef.current.startTime = performance.now();
      physicsRef.current.settledNotified = false;
      setPeakMbps(0);
    } else if (phase === 'settling') {
      physicsRef.current.settleStartTime = performance.now();
      physicsRef.current.settleOrigin = physicsRef.current.value;
      physicsRef.current.settledNotified = false;
    } else if (phase === 'idle') {
      physicsRef.current.value = 0;
      physicsRef.current.velocity = 0;
      setDisplayMbps(0);
      setPeakMbps(0);
      stageLabelRef.current = 'STANDBY';
      setStageLabel('STANDBY');
    } else if (phase === 'locked' && targetMbps !== null) {
      physicsRef.current.value = targetMbps;
      physicsRef.current.velocity = 0;
      setDisplayMbps(targetMbps);
      setPeakMbps((prev) => Math.max(prev, targetMbps));
      stageLabelRef.current = 'MEASURED';
      setStageLabel('MEASURED');
    }
  }, [phase, targetMbps]);

  useEffect(() => {
    if (phase === 'idle' || phase === 'locked') return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      if (phase === 'settling' && targetMbps !== null) {
        setDisplayMbps(targetMbps);
        setPeakMbps(targetMbps);
        setStageLabel('MEASURED');
        onSettledRef.current?.();
      } else {
        setDisplayMbps(85);
        setStageLabel('MEASURING');
      }
      return;
    }

    let rafId = 0;
    let lastTime = performance.now();
    let lastUiUpdate = lastTime;

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const state = physicsRef.current;
      let target = 0;

      if (phase === 'running') {
        const elapsed = (now - state.startTime) / 1000;
        const nextStageLabel = getProbeStageLabel(elapsed);
        if (nextStageLabel !== stageLabelRef.current) {
          stageLabelRef.current = nextStageLabel;
          setStageLabel(nextStageLabel);
        }

        if (elapsed < 0.9) {
          // Initial race-car rev / latency ping flutter
          const ramp = elapsed / 0.9;
          target = 18 + ramp * 34 + Math.sin(elapsed * 16) * 8;
        } else {
          // Keep the presentation needle in a modest discovery range while
          // the server-side measurement runs. The actual throughput arrives
          // only when the request completes, so a high synthetic sweep would
          // imply a measurement we do not have yet.
          const t = elapsed - 0.9;
          const base = 28 + Math.sin(t * 0.55) * 3;
          const wave =
            Math.sin(t * 1.7) * 2.5 +
            Math.sin(t * 3.2 + 1.1) * 1.5;
          target = Math.max(8, base + wave);
        }
      } else if (phase === 'settling') {
        if (stageLabelRef.current !== 'LOCKING SIGNAL') {
          stageLabelRef.current = 'LOCKING SIGNAL';
          setStageLabel('LOCKING SIGNAL');
        }
        const accurate = targetMbps ?? 0;
        const settleElapsed = (now - state.settleStartTime) / 1000;
        const settleDuration = 1.05;
        const progress = Math.min(settleElapsed / settleDuration, 1);
        // Cubic ease-out toward the exact measured value with decaying micro-jitter
        const ease = 1 - Math.pow(1 - progress, 3);
        const jitter = (1 - progress) * Math.sin(settleElapsed * 18) * Math.max(4, accurate * 0.08);
        target = state.settleOrigin + (accurate - state.settleOrigin) * ease + jitter;

        if (
          progress >= 1 &&
          Math.abs(state.value - accurate) < 0.15 &&
          Math.abs(state.velocity) < 1.2 &&
          !state.settledNotified
        ) {
          state.value = accurate;
          state.velocity = 0;
          state.settledNotified = true;
          setDisplayMbps(accurate);
          setPeakMbps((prev) => Math.max(prev, accurate));
          stageLabelRef.current = 'MEASURED';
          setStageLabel('MEASURED');
          onSettledRef.current?.();
          return;
        }
      }

      // Spring-damper needle physics for mechanical inertia
      const stiffness = phase === 'settling' ? 95 : 70;
      const damping = phase === 'settling' ? 15 : 11;
      const accel = (target - state.value) * stiffness - state.velocity * damping;
      state.velocity += accel * dt;
      state.value = Math.max(0, state.value + state.velocity * dt);

      if (now - lastUiUpdate >= 50) {
        lastUiUpdate = now;
        setDisplayMbps(state.value);
        setPeakMbps((prev) => Math.max(prev, state.value));
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [phase, targetMbps]);

  const ratio = speedToRatio(displayMbps);
  const needleAngle = speedToAngle(displayMbps);
  const peakAngle = speedToAngle(peakMbps);

  const ticks = useMemo(() => {
    const items: Array<{
      angle: number;
      major: boolean;
      label?: string;
      ratio: number;
    }> = [];
    const lastIdx = SCALE_STOPS.length - 1;
    const subDivisions = 4;

    for (let i = 0; i < lastIdx; i++) {
      for (let s = 0; s < subDivisions; s++) {
        const r = (i + s / subDivisions) / lastIdx;
        items.push({
          angle: START_ANGLE + r * SWEEP_ANGLE,
          major: s === 0,
          label: s === 0 ? formatStopLabel(SCALE_STOPS[i]) : undefined,
          ratio: r,
        });
      }
    }
    items.push({
      angle: END_ANGLE,
      major: true,
      label: formatStopLabel(SCALE_STOPS[lastIdx]),
      ratio: 1,
    });
    return items;
  }, []);

  const shiftLights = useMemo(() => {
    return Array.from({ length: SHIFT_LIGHT_COUNT }, (_, idx) => {
      const threshold = (idx + 1) / SHIFT_LIGHT_COUNT;
      const lit = ratio >= threshold - 0.03 && displayMbps > 0.5;
      const zone = idx >= SHIFT_LIGHT_COUNT - 3 ? 'redline' : idx >= SHIFT_LIGHT_COUNT - 6 ? 'mid' : 'low';
      return { idx, lit, zone };
    });
  }, [ratio, displayMbps]);

  const bgTrackPath = useMemo(
    () => describeArc(CX, CY, TRACK_RADIUS, START_ANGLE, END_ANGLE),
    [],
  );
  const redlineTrackPath = useMemo(
    () => describeArc(CX, CY, TRACK_RADIUS, START_ANGLE + SWEEP_ANGLE * 0.75, END_ANGLE),
    [],
  );
  const activeArcPath = useMemo(
    () => describeArc(CX, CY, TRACK_RADIUS, START_ANGLE, Math.max(START_ANGLE, needleAngle)),
    [needleAngle],
  );

  const peakPos = polarToCartesian(CX, CY, TRACK_RADIUS + 11, peakAngle);
  const formattedSpeed = displayMbps >= 100 ? displayMbps.toFixed(1) : displayMbps.toFixed(1);
  const isLive = phase === 'running' || phase === 'settling';

  return (
    <div className="relative mx-auto flex w-full max-w-md flex-col items-center select-none">
      {/* RPM Shift-Light Bar */}
      <div
        className="mb-2 flex items-center gap-1.5 rounded-full border border-white/10 bg-black/60 px-3 py-1.5 backdrop-blur-md"
        aria-hidden="true"
      >
        {shiftLights.map((light) => {
          let colorClass = 'bg-white/10 shadow-none';
          if (light.lit) {
            if (light.zone === 'redline') {
              colorClass = 'bg-pink-500 shadow-[0_0_8px_rgba(236,72,153,0.9)]';
            } else if (light.zone === 'mid') {
              colorClass = 'bg-violet-400 shadow-[0_0_8px_rgba(167,139,250,0.85)]';
            } else {
              colorClass = 'bg-cyan-300 shadow-[0_0_8px_rgba(34,211,238,0.85)]';
            }
          }
          return (
            <span
              key={light.idx}
              className={`h-2 w-2.5 rounded-sm transition-colors duration-75 ${colorClass}`}
            />
          );
        })}
      </div>

      {/* Analog + Digital Race Car Dial */}
      <div className="relative w-full">
        <svg
          viewBox="0 0 360 305"
          className="h-auto w-full overflow-visible drop-shadow-[0_0_24px_rgba(34,211,238,0.12)]"
          role="img"
          aria-label={`Speedometer gauge showing ${formattedSpeed} Mbps`}
        >
          <defs>
            <linearGradient id="speedo-arc-grad" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#22d3ee" />
              <stop offset="60%" stopColor="#8b5cf6" />
              <stop offset="100%" stopColor="#ec4899" />
            </linearGradient>
            <linearGradient id="speedo-needle-grad" x1="0%" y1="100%" x2="0%" y2="0%">
              <stop offset="0%" stopColor="#0e7490" />
              <stop offset="55%" stopColor="#22d3ee" />
              <stop offset="100%" stopColor="#ffffff" />
            </linearGradient>
            <radialGradient id="speedo-face-grad" cx="50%" cy="50%" r="55%">
              <stop offset="0%" stopColor="rgba(34,211,238,0.08)" />
              <stop offset="65%" stopColor="rgba(10,10,16,0.75)" />
              <stop offset="100%" stopColor="rgba(5,5,8,0.95)" />
            </radialGradient>
            <filter id="speedo-glow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="3.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Outer bezel ring */}
          <circle
            cx={CX}
            cy={CY}
            r={148}
            fill="url(#speedo-face-grad)"
            stroke="rgba(255,255,255,0.08)"
            strokeWidth="1.5"
          />
          <circle
            cx={CX}
            cy={CY}
            r={142}
            fill="none"
            stroke="rgba(34,211,238,0.14)"
            strokeWidth="1"
            strokeDasharray="3 5"
          />

          {/* Background track */}
          <path
            d={bgTrackPath}
            fill="none"
            stroke="rgba(255,255,255,0.07)"
            strokeWidth="12"
            strokeLinecap="round"
          />

          {/* Redline zone highlight */}
          <path
            d={redlineTrackPath}
            fill="none"
            stroke="rgba(236,72,153,0.22)"
            strokeWidth="12"
            strokeLinecap="round"
          />

          {/* Active swept arc */}
          {activeArcPath && (
            <path
              d={activeArcPath}
              fill="none"
              stroke="url(#speedo-arc-grad)"
              strokeWidth="12"
              strokeLinecap="round"
              filter="url(#speedo-glow)"
            />
          )}

          {/* Tick marks & numeric scale */}
          {ticks.map((tick, idx) => {
            const outer = polarToCartesian(CX, CY, TRACK_RADIUS - 10, tick.angle);
            const inner = polarToCartesian(
              CX,
              CY,
              TRACK_RADIUS - (tick.major ? 22 : 16),
              tick.angle,
            );
            const passed = ratio >= tick.ratio && displayMbps > 0.2;
            const isRedline = tick.ratio >= 0.75;

            const stroke = passed
              ? isRedline
                ? '#f472b6'
                : '#67e8f9'
              : isRedline
                ? 'rgba(236,72,153,0.45)'
                : 'rgba(255,255,255,0.25)';

            const labelPos = tick.label
              ? polarToCartesian(CX, CY, TRACK_RADIUS - 36, tick.angle)
              : null;

            return (
              <g key={idx}>
                <line
                  x1={outer.x}
                  y1={outer.y}
                  x2={inner.x}
                  y2={inner.y}
                  stroke={stroke}
                  strokeWidth={tick.major ? 2.2 : 1.2}
                  strokeLinecap="round"
                />
                {tick.label && labelPos && (
                  <text
                    x={labelPos.x}
                    y={labelPos.y}
                    textAnchor="middle"
                    dominantBaseline="central"
                    className="font-mono text-[10px] font-semibold"
                    fill={passed ? '#e0f2fe' : 'rgba(255,255,255,0.45)'}
                  >
                    {tick.label}
                  </text>
                )}
              </g>
            );
          })}

          {/* Peak-hold marker */}
          {peakMbps > 1 && (
            <g
              transform={`translate(${peakPos.x}, ${peakPos.y}) rotate(${peakAngle})`}
              aria-hidden="true"
            >
              <polygon points="0,4 -4,-4 4,-4" fill="#fbbf24" opacity="0.9" />
            </g>
          )}

          {/* Analog Needle */}
          <g transform={`translate(${CX}, ${CY}) rotate(${needleAngle})`}>
            <polygon
              points={`-3.5,18 3.5,18 1.2,-${NEEDLE_LENGTH} -1.2,-${NEEDLE_LENGTH}`}
              fill="url(#speedo-needle-grad)"
              filter="url(#speedo-glow)"
            />
          </g>

          {/* Center hub cap */}
          <circle cx={CX} cy={CY} r={14} fill="#0a0a0f" stroke="rgba(34,211,238,0.5)" strokeWidth="2" />
          <circle
            cx={CX}
            cy={CY}
            r={5}
            fill={isLive ? '#22d3ee' : '#67e8f9'}
            className={isLive ? 'animate-pulse' : ''}
          />
        </svg>

        {/* Digital Readout Overlay (bottom-center dash cutout) */}
        <div className="pointer-events-none absolute inset-x-0 bottom-3 flex flex-col items-center">
          <span
            className={`mb-1 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.22em] ${
              phase === 'locked'
                ? 'border-cyan-400/40 bg-cyan-400/10 text-cyan-200'
                : 'border-violet-400/35 bg-violet-500/10 text-cyan-300/90'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                phase === 'locked' ? 'bg-cyan-300' : 'animate-ping bg-cyan-400'
              }`}
            />
            {stageLabel}
          </span>

          <div className="flex items-baseline gap-1.5 rounded-xl border border-white/10 bg-black/75 px-4 py-1.5 backdrop-blur-md">
            <span className="bg-gradient-to-r from-cyan-200 via-sky-100 to-cyan-300 bg-clip-text font-mono text-4xl font-black tabular-nums tracking-tight text-transparent sm:text-[2.65rem]">
              {formattedSpeed}
            </span>
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-white/45">
              Mbps
            </span>
          </div>

          {peakMbps > 1 && (
            <p className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-amber-300/80">
              Peak {peakMbps.toFixed(1)} Mbps
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
