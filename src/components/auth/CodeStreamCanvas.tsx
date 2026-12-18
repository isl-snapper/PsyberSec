import { useEffect, useRef } from 'react';

const STREAMS = [
  'ACCESS::DENIED // intrusion.blocked()',
  'FIREWALL_BREACH → COUNTER_MEASURE',
  '0xDEAD 0xBEEF PAYLOAD_NULLIFIED',
  'CVE-2024-9999 EXPLOIT_INTERCEPTED',
  'SYSCALL 0x0b execve() → KILLED',
  'SHA256::VERIFY SIGNATURE_INVALID',
  'heap.overflow.detected → SANDBOX',
  'INJECTION_VECTOR → QUARANTINE',
  'RAW_SOCKET_HIJACK → TERMINATED',
  'script src=[BLOCKED] XSS_NEUTERED',
  'ROOTKIT_DETECTED → ERADICATED',
  'privilege.escalation → REVOKED',
  'SQL::INJECTION → SANITIZED',
  'ARP_SPOOFING_DETECTED → BLOCKED',
  'BRUTE_FORCE rate_limit=0 → BAN',
  'C2_SERVER 185.220.x.x → SINKHOLE',
  'RANSOMWARE sig=LOCKBIT → HALTED',
  'keylogger.dll → MEMORY_WIPED',
  'ZERO_DAY unpatched → SHIELDED',
  'TOR_NODE exit.relay → FLAGGED',
  'beacon.interval=60s → JAMMED',
  'MIMIKATZ lsass.dump → BLOCKED',
  'lateral.movement → ISOLATED',
  '>>PSYBERSEC PROTECTING<<',
  'threat.actor = NEUTRALIZED',
  'cryptominer.wasm → DISABLED',
  'BOTNET cmd.recv → DISCARDED',
  'exfil.stream 443 → SEVERED',
];

interface Stream {
  x: number;
  y: number;
  speed: number;
  line: string;
  alpha: number;
  size: number;
  lean: number;
  glowT: number;
  isDanger: boolean;
  isPsyber: boolean;
}

export function CodeStreamCanvas({ className = '' }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvasEl = ref.current;
    if (!canvasEl) return;
    const canvas: HTMLCanvasElement = canvasEl;
    const ctx = canvas.getContext('2d')!;
    let raf = 0;
    let streams: Stream[] = [];
    const dpr = () => window.devicePixelRatio || 1;

    function spawn(yOverride?: number): Stream {
      const line = STREAMS[Math.floor(Math.random() * STREAMS.length)];
      return {
        x: Math.random() * (canvas.offsetWidth + 200) - 100,
        y: yOverride ?? -60,
        speed: 0.9 + Math.random() * 1.6,
        line,
        alpha: 0.15 + Math.random() * 0.65,
        size: 10.5 + Math.random() * 4,
        lean: (Math.random() - 0.5) * 0.12,
        glowT: Math.random() * Math.PI * 2,
        isDanger: line.includes('DEAD') || line.includes('EXPLOIT') || line.includes('RANSOM') || line.includes('ROOTKIT') || line.includes('ZERO'),
        isPsyber: line.includes('PSYBERSEC') || line.includes('NEUTRALIZED') || line.includes('PROTECTING'),
      };
    }

    function resize() {
      const d = dpr();
      canvas.width = canvas.offsetWidth * d;
      canvas.height = canvas.offsetHeight * d;
    }

    function init() {
      streams = Array.from({ length: 48 }, () => spawn(Math.random() * canvas.offsetHeight));
    }

    function draw(t: number) {
      const d = dpr();
      const W = canvas.offsetWidth;
      const H = canvas.offsetHeight;
      ctx.setTransform(d, 0, 0, d, 0, 0);
      ctx.clearRect(0, 0, W, H);

      for (const s of streams) {
        s.glowT += 0.025;
        const flicker = 0.72 + 0.28 * Math.sin(s.glowT);
        const a = s.alpha * flicker;

        ctx.save();
        ctx.font = `${s.size}px "JetBrains Mono", monospace`;
        ctx.textBaseline = 'top';
        ctx.transform(1, s.lean, 0, 1, 0, 0);

        if (s.isPsyber) {
          ctx.shadowBlur = 22;
          ctx.shadowColor = 'rgba(236,72,153,1)';
          ctx.fillStyle = `rgba(251,191,36,${Math.min(a * 1.4, 1)})`;
        } else if (s.isDanger) {
          ctx.shadowBlur = 18;
          ctx.shadowColor = 'rgba(239,68,68,0.9)';
          ctx.fillStyle = `rgba(252,165,165,${a})`;
        } else if (a > 0.55) {
          ctx.shadowBlur = 16;
          ctx.shadowColor = 'rgba(34,211,238,0.85)';
          ctx.fillStyle = `rgba(103,232,249,${a})`;
        } else {
          ctx.shadowBlur = 5;
          ctx.shadowColor = 'rgba(100,80,160,0.4)';
          ctx.fillStyle = `rgba(80,110,160,${a * 0.7})`;
        }

        ctx.fillText(s.line, s.x, s.y);
        ctx.restore();

        s.y += s.speed;
        s.x += s.lean * 1.0;

        if (s.y > H + 60) Object.assign(s, spawn());
      }
    }

    let prev = 0;
    function loop(t: number) {
      draw(t - prev);
      prev = t;
      raf = requestAnimationFrame(loop);
    }

    resize();
    init();
    raf = requestAnimationFrame(loop);
    const ro = new ResizeObserver(() => { resize(); init(); });
    ro.observe(canvas);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, []);

  return <canvas ref={ref} className={`block h-full w-full ${className}`} aria-hidden />;
}
