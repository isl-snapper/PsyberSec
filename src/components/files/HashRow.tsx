import { useState } from 'react';
import { Copy, Check } from 'lucide-react';

export function HashRow({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);

  function handleCopy() {
    navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-white/[0.06] bg-black/20 px-3 py-2.5">
      <div className="min-w-0">
        <p className="font-mono text-[0.65rem] uppercase tracking-wider text-white/35">{label}</p>
        <p className="tabular truncate font-mono text-xs text-cyan-soft/90">{value}</p>
      </div>
      <button onClick={handleCopy} className="shrink-0 rounded-md p-1.5 text-white/40 transition-colors hover:bg-white/[0.06] hover:text-white/80">
        {copied ? <Check className="h-3.5 w-3.5 text-cyan" /> : <Copy className="h-3.5 w-3.5" />}
      </button>
    </div>
  );
}
