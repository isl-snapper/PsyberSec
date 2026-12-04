// The distinct "AI/async is working" motif — a spinning radar ring around a
// relevant icon, used specifically for multi-second LLM/RAG calls. Never
// reuse a quick three-dot typing indicator for this (per technique library).

export function AsyncLoader({ label }: { label: string }) {
  return (
    <div className="flex flex-col items-center gap-4 py-10">
      <div className="relative h-16 w-16">
        <svg viewBox="0 0 64 64" className="h-full w-full">
          <circle cx="32" cy="32" r="26" fill="none" stroke="rgba(139,92,246,0.15)" strokeWidth="2" />
          <circle
            cx="32"
            cy="32"
            r="26"
            fill="none"
            stroke="url(#loaderGrad)"
            strokeWidth="2.5"
            strokeDasharray="60 120"
            strokeLinecap="round"
            className="radar-sweep"
          />
          <defs>
            <linearGradient id="loaderGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#8b5cf6" />
              <stop offset="100%" stopColor="#22d3ee" />
            </linearGradient>
          </defs>
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="h-2 w-2 animate-pulse rounded-full bg-violet shadow-[0_0_8px_2px_rgba(139,92,246,0.8)]" />
        </div>
      </div>
      <p className="font-mono text-xs uppercase tracking-wider text-white/50">{label}</p>
    </div>
  );
}
