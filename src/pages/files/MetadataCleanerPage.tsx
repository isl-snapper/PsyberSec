import { useState } from 'react';
import { ImageOff, Eye, Sparkles, Download } from 'lucide-react';
import { PageSweep } from '@/components/primitives/PageSweep';
import { GlassCard } from '@/components/primitives/GlassCard';
import { Button } from '@/components/primitives/Button';
import { AsyncLoader } from '@/components/primitives/AsyncLoader';
import { EmptyState } from '@/components/primitives/EmptyState';
import { ScanConsole } from '@/components/detectors/ScanConsole';
import { DropZone } from '@/components/files/DropZone';
import { DocumentPeelIllustration } from '@/components/files/DocumentPeelIllustration';
import { MetadataTagChip } from '@/components/files/MetadataTagChip';
import { inspectMetadata, cleanMetadata } from '@/lib/file-safety-api';

// METADATA CLEANER — two-step flow distinct from File Safety: inspect
// first (shows what WOULD be removed, non-destructively — the backend's
// own /inspect route exists specifically for this preview), then clean on
// confirmation. The "peel away" animation gives the abstract act of
// stripping metadata a concrete, watchable moment distinct from File
// Safety's x-ray reveal and the detector trio's confetti burst.

export function MetadataCleanerPage() {
  const [file, setFile] = useState<File | null>(null);
  const [inspecting, setInspecting] = useState(false);
  const [cleaning, setCleaning] = useState(false);
  const [metadata, setMetadata] = useState<Record<string, unknown> | null>(null);
  const [peeling, setPeeling] = useState(false);
  const [cleaned, setCleaned] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleInspect() {
    if (!file) return;
    setInspecting(true);
    setError(null);
    setMetadata(null);
    setCleaned(false);
    try {
      const res = await inspectMetadata(file);
      setMetadata(res.metadata);
    } catch (e: any) {
      setError(e.message ?? 'Could not inspect this file.');
    } finally {
      setInspecting(false);
    }
  }

  async function handleClean() {
    if (!file) return;
    setPeeling(true);
    setCleaning(true);
    setError(null);
    try {
      const blob = await cleanMetadata(file);
      setTimeout(() => {
        setCleaned(true);
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `cleaned-${file.name}`;
        a.click();
        URL.revokeObjectURL(url);
      }, 650); // lets the peel-away animation play before triggering the download
    } catch (e: any) {
      setError(e.message ?? 'Could not clean this file.');
    } finally {
      setCleaning(false);
    }
  }

  const metadataEntries = metadata ? Object.entries(metadata).filter(([, v]) => v != null && v !== '') : [];

  return (
    <div>
      <PageSweep accentFrom="#ec4899" accentTo="#8b5cf6" />

      <div className="glitch-in mb-6">
        <div className="mb-3 flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.35em] text-magenta-soft">
          <ImageOff className="h-3.5 w-3.5" />
          file & network
        </div>
        <h1 className="bg-gradient-to-r from-pink-300 via-fuchsia-100 to-violet-300 bg-clip-text font-display text-5xl font-black leading-[0.95] tracking-tight text-transparent sm:text-6xl">Metadata Cleaner</h1>
        <p className="mt-1 max-w-lg text-sm text-white/45">
          Strip hidden details — GPS location, camera info, author data — from images and documents before you share them. Fully local.
        </p>
      </div>

      <ScanConsole accent="magenta">
        <DocumentPeelIllustration cleaned={cleaned} />
        <DropZone
          selectedFile={file}
          onFileSelected={(f) => {
            setFile(f);
            setMetadata(null);
            setCleaned(false);
          }}
          accent="cyan"
          hint="Images and documents supported"
        />

        <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
          <Button variant="outline" onClick={handleInspect} loading={inspecting} disabled={!file} icon={<Eye className="h-4 w-4" />}>
            Inspect first
          </Button>
          <Button variant="danger" onClick={handleClean} loading={cleaning} disabled={!file} icon={<Sparkles className="h-4 w-4" />}>
            Strip & download
          </Button>
        </div>
      </ScanConsole>

      {error && (
        <p className="glitch-in mt-4 rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 font-mono text-xs text-danger-soft">
          {error}
        </p>
      )}

      {inspecting && (
        <GlassCard className="mt-6 p-6">
          <AsyncLoader label="reading embedded metadata" />
        </GlassCard>
      )}

      {metadata && !inspecting && (
        <GlassCard className="glitch-in mt-6 p-6">
          <h2 className="mb-4 font-display text-base font-semibold text-white/90">
            {metadataEntries.length === 0 ? 'No metadata found' : `${metadataEntries.length} fields found`}
          </h2>
          {metadataEntries.length === 0 ? (
            <EmptyState
              icon={<ImageOff className="h-6 w-6" />}
              title="This file is already clean"
              description="No embedded metadata was found — nothing needs to be stripped."
            />
          ) : (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {metadataEntries.map(([key, value], i) => (
                <div key={key} style={{ animationDelay: `${Math.min(i * 0.04, 0.3)}s` }} className="glitch-in">
                  <MetadataTagChip label={key} value={String(value)} peeling={peeling} />
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      )}

      {cleaned && (
        <div className="glitch-in mt-4 flex items-center gap-2 rounded-xl border border-cyan/25 bg-cyan/[0.06] px-4 py-3 font-mono text-xs text-cyan-soft">
          <Download className="h-3.5 w-3.5" />
          Cleaned file downloaded — all metadata removed.
        </div>
      )}
    </div>
  );
}
