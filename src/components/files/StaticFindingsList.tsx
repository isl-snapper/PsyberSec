import { AlertTriangle, Info, ShieldAlert } from 'lucide-react';
import { clsx } from '@/lib/clsx';

interface Finding {
  severity: 'info' | 'suspicious' | 'dangerous';
  label: string;
  detail: string;
}

const ICONS = { info: Info, suspicious: AlertTriangle, dangerous: ShieldAlert };
const COLORS = {
  info: 'text-white/40 border-white/10 bg-white/[0.02]',
  suspicious: 'text-warn border-warn/25 bg-warn/[0.05]',
  dangerous: 'text-danger-soft border-danger/25 bg-danger/[0.06]',
};

export function StaticFindingsList({ findings }: { findings: Finding[] }) {
  if (findings.length === 0) {
    return (
      <p className="rounded-lg border border-cyan/20 bg-cyan/[0.04] px-3 py-2.5 font-mono text-xs text-cyan-soft">
        No static analysis flags found.
      </p>
    );
  }
  return (
    <div className="space-y-2">
      {findings.map((f, i) => {
        const Icon = ICONS[f.severity];
        return (
          <div
            key={i}
            style={{ animationDelay: `${Math.min(i * 0.06, 0.3)}s` }}
            className={clsx('glitch-in flex gap-3 rounded-lg border p-3', COLORS[f.severity])}
          >
            <Icon className="h-4 w-4 shrink-0 mt-0.5" />
            <div>
              <p className="font-display text-sm font-medium">{f.label}</p>
              <p className="mt-0.5 text-xs leading-relaxed opacity-80">{f.detail}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
