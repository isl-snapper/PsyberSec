import { Zap } from 'lucide-react';

export function MatchedPatternList({ patterns }: { patterns: string[] }) {
  if (patterns.length === 0) return null;
  return (
    <div className="space-y-2">
      <p className="font-mono text-[0.68rem] uppercase tracking-wider text-white/40">Matched patterns</p>
      <div className="flex flex-wrap gap-2">
        {patterns.map((p, i) => (
          <span
            key={i}
            style={{ animationDelay: `${Math.min(i * 0.05, 0.3)}s` }}
            className="glitch-in flex items-center gap-1.5 rounded-lg border border-magenta/25 bg-magenta/[0.06] px-2.5 py-1.5 font-mono text-xs text-magenta-soft"
          >
            <Zap className="h-3 w-3" />
            {p}
          </span>
        ))}
      </div>
    </div>
  );
}
