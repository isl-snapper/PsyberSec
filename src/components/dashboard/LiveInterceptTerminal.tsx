import { useEffect, useState } from 'react';
import { Pause, Play, Terminal } from 'lucide-react';

interface LogEntry {
  id: string;
  ts: string;
  module: string;
  hex: string;
  message: string;
  level: 'info' | 'warn' | 'crit' | 'ok';
}

const STREAM_POOL: Omit<LogEntry, 'id' | 'ts'>[] = [
  { module: 'SCAM_NET', hex: '0x7F1A', message: 'heuristics=0.96 urgency_spoof -> QUARANTINED', level: 'crit' },
  { module: 'AST_CORE', hex: '0x4B02', message: 'sql_concat sink flagged at app.py:42', level: 'warn' },
  { module: 'ENTROPY ', hex: '0x9C11', message: 'invoice_Q4.pdf shannon=5.42 [CLEAN]', level: 'ok' },
  { module: 'WIFI_ARP', hex: '0x2E88', message: 'gateway BSSID verified :: zero ARP spoof', level: 'ok' },
  { module: 'JOB_LENS', hex: '0xD04F', message: 'advance_fee pattern matched ("training kit")', level: 'crit' },
  { module: 'E2EE_KEY', hex: '0x1A90', message: 'libsodium enclave rotated ephemeral nonce', level: 'info' },
  { module: 'SANDBOX ', hex: '0x88F3', message: 'outbound telemetry=0B :: airgap verified', level: 'info' },
  { module: 'META_CUT', hex: '0x55C7', message: 'stripped EXIF/GPS & XMP chunks (14 tags)', level: 'ok' },
];

function nowTime() {
  const d = new Date();
  return d.toTimeString().slice(0, 8) + '.' + String(d.getMilliseconds()).padStart(3, '0');
}

export function LiveInterceptTerminal() {
  const [paused, setPaused] = useState(false);
  const [logs, setLogs] = useState<LogEntry[]>(() =>
    STREAM_POOL.slice(0, 6).map((item, idx) => ({
      ...item,
      id: `init-${idx}`,
      ts: nowTime(),
    })),
  );

  useEffect(() => {
    if (paused) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;

    let cursor = 6;
    const id = setInterval(() => {
      const next = STREAM_POOL[cursor % STREAM_POOL.length];
      cursor += 1;
      setLogs((prev) => [
        ...prev.slice(-6),
        { ...next, id: `${Date.now()}-${cursor}`, ts: nowTime() },
      ]);
    }, 2400);

    return () => clearInterval(id);
  }, [paused]);

  const levelStyles: Record<LogEntry['level'], string> = {
    crit: 'text-danger-soft',
    warn: 'text-warn',
    ok: 'text-cyan-soft',
    info: 'text-violet-soft',
  };

  return (
    <div className="relative flex h-full flex-col py-3">
      {/* Top terminal chrome */}
      <div className="flex items-center justify-between px-1 py-2.5">
        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-danger/80" />
            <span className="h-2 w-2 rounded-full bg-warn/80" />
            <span className="h-2 w-2 rounded-full bg-cyan/80" />
          </div>
          <Terminal className="h-3.5 w-3.5 text-cyan/80" />
          <span className="font-mono text-[0.68rem] uppercase tracking-[0.18em] text-white/70">
            enclave://intercept.stream
          </span>
        </div>

        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          className="flex items-center gap-1.5 px-2 py-1 font-mono text-[0.62rem] uppercase tracking-wider text-white/60 transition hover:text-cyan"
        >
          {paused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
          {paused ? 'Resume' : 'Live'}
        </button>
      </div>

      {/* Log stream body */}
      <div className="relative flex-1 space-y-1.5 p-4 font-mono text-[0.72rem] leading-relaxed">
        {logs.map((entry, idx) => (
          <div
            key={entry.id}
            className="flex items-baseline gap-2 rounded px-1.5 py-0.5 transition-colors hover:bg-white/[0.03]"
            style={{ opacity: idx === 0 ? 0.55 : 1 }}
          >
            <span className="shrink-0 text-white/25">[{entry.ts}]</span>
            <span className="shrink-0 text-violet-soft/80">[{entry.module}]</span>
            <span className="hidden shrink-0 text-white/25 sm:inline">{entry.hex}</span>
            <span className={`truncate ${levelStyles[entry.level]}`}>{entry.message}</span>
          </div>
        ))}

        {/* Prompt line */}
        <div className="flex items-center gap-2 pt-1.5 text-cyan/80">
          <span className="text-violet-soft">root@psyber-enclave</span>
          <span className="text-white/30">:~#</span>
          <span className="text-white/60">watch --zero-trust --local-only</span>
          <span className="anim-caret text-cyan">▌</span>
        </div>
      </div>
    </div>
  );
}
