import { useState } from 'react';
import { FileScan, ScanLine, ShieldCheck } from 'lucide-react';
import { PageSweep } from '@/components/primitives/PageSweep';
import { GlassCard } from '@/components/primitives/GlassCard';
import { Button } from '@/components/primitives/Button';
import { Badge } from '@/components/primitives/Badge';
import { AsyncLoader } from '@/components/primitives/AsyncLoader';
import { ScanConsole } from '@/components/detectors/ScanConsole';
import { RadialGauge } from '@/components/detectors/RadialGauge';
import { MatchedPatternList } from '@/components/detectors/MatchedPatternList';
import { ModelPicker } from '@/components/detectors/ModelPicker';
import { DropZone } from '@/components/files/DropZone';
import { XrayFileIllustration } from '@/components/files/XrayFileIllustration';
import { HashRow } from '@/components/files/HashRow';
import { EntropyMeter } from '@/components/files/EntropyMeter';
import { StaticFindingsList } from '@/components/files/StaticFindingsList';
import { useDetectorPrefs } from '@/lib/detector-store';
import { checkFileSafety, type FileSafetyVerdict } from '@/lib/file-safety-api';

// FILE SAFETY CHECKER — never executes the uploaded file, matching the
// backend's own hard constraint (Module 3). The illustration (X-ray slice
// reveal) visually communicates "we're looking AT it, not running it" —
// layers separating to show hash/structure, the file itself staying
// intact at the front.

export function FileSafetyPage() {
  const [file, setFile] = useState<File | null>(null);
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState<FileSafetyVerdict | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { provider, modelId } = useDetectorPrefs();

  async function handleScan() {
    if (!file || !modelId) return;
    setScanning(true);
    setError(null);
    setResult(null);
    try {
      const res = await checkFileSafety(file, provider, modelId);
      setResult(res);
    } catch (e: any) {
      setError(e.message ?? 'Scan failed — check your API key in Settings.');
    } finally {
      setScanning(false);
    }
  }

  return (
    <div>
      <PageSweep accentFrom="#8b5cf6" accentTo="#ec4899" />

      <div className="glitch-in mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="mb-3 flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.35em] text-violet-soft">
            <FileScan className="h-3.5 w-3.5" />
            file & network
          </div>
          <h1 className="bg-gradient-to-r from-cyan-300 via-violet-200 to-violet-400 bg-clip-text font-display text-5xl font-black leading-[0.95] tracking-tight text-transparent sm:text-6xl">File Safety Checker</h1>
          <p className="mt-1 max-w-lg text-sm text-white/45">
            Upload any file. It's never opened or run — only its hash, structure, and known-bad reputation are checked.
          </p>
        </div>
        <ModelPicker />
      </div>

      <ScanConsole accent="violet">
        <XrayFileIllustration scanning={scanning} />
        <DropZone selectedFile={file} onFileSelected={(f) => { setFile(f); setResult(null); }} hint="Static analysis only — nothing is ever executed" />

        <div className="mt-4 flex items-center justify-end">
          <Button onClick={handleScan} loading={scanning} disabled={!file || !modelId} icon={<ScanLine className="h-4 w-4" />}>
            Scan file
          </Button>
        </div>
      </ScanConsole>

      {error && (
        <p className="glitch-in mt-4 rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 font-mono text-xs text-danger-soft">
          {error}
        </p>
      )}

      {scanning && (
        <GlassCard className="mt-6 p-6">
          <AsyncLoader label="computing hashes · checking reputation · analyzing structure" />
        </GlassCard>
      )}

      {result && !scanning && (
        <div className="mt-6 grid gap-4 md:grid-cols-5">
          <GlassCard className="glitch-in p-6 md:col-span-2">
            <div className="flex flex-col items-center gap-4 text-center">
              <RadialGauge riskLevel={result.riskLevel} />
              <Badge tone={result.riskLevel}>{result.riskLevel}</Badge>
              <p className="text-sm leading-relaxed text-white/75">{result.explanation}</p>
            </div>
          </GlassCard>

          <GlassCard className="glitch-in space-y-5 p-6 md:col-span-3" style={{ animationDelay: '0.08s' }}>
            <div>
              <p className="mb-2 font-mono text-[0.65rem] uppercase tracking-wider text-white/40">
                Detected type · {result.staticAnalysis.detectedFileKind}
              </p>
              <EntropyMeter value={result.staticAnalysis.entropy} />
            </div>

            <div className="space-y-2">
              <HashRow label="SHA-256" value={result.hashes.sha256} />
              <HashRow label="SHA-1" value={result.hashes.sha1} />
              <HashRow label="MD5" value={result.hashes.md5} />
            </div>

            {result.virusTotal.found && (
              <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2">
                <ShieldCheck className="h-4 w-4 text-cyan-soft" />
                <span className="tabular font-mono text-xs text-white/70">
                  {result.virusTotal.maliciousCount}/{result.virusTotal.totalEngines} security engines flagged this file
                </span>
              </div>
            )}

            <StaticFindingsList findings={result.staticAnalysis.findings} />
            <MatchedPatternList patterns={result.matchedPatterns} />
          </GlassCard>
        </div>
      )}
    </div>
  );
}
