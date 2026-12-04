export function EntropyMeter({ value }: { value: number }) {
  // 0-8 bits/byte scale, per the backend's static-analysis entropy calc
  const pct = Math.min((value / 8) * 100, 100);
  const isHigh = value > 7.5;

  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between">
        <span className="font-mono text-[0.65rem] uppercase tracking-wider text-white/35">Entropy</span>
        <span className={`tabular font-mono text-xs ${isHigh ? 'text-warn' : 'text-white/60'}`}>{value.toFixed(2)} bits/byte</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
        <div
          className="h-full rounded-full transition-all duration-700 ease-out"
          style={{
            width: `${pct}%`,
            background: isHigh ? 'linear-gradient(90deg, #f59e0b, #ef4444)' : 'linear-gradient(90deg, #8b5cf6, #22d3ee)',
          }}
        />
      </div>
    </div>
  );
}
