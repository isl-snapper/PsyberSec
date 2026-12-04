// The shared "the system is actively reading your content" visual —
// distinct from AsyncLoader's radar ring (which signals generic waiting);
// this one overlays directly on the textarea being scanned, as a sweeping
// gradient beam, so the metaphor reads as "scanning the text" specifically.

export function ScanBeamOverlay() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-xl">
      <div
        className="scan-beam absolute left-0 right-0 h-20"
        style={{
          background: 'linear-gradient(to bottom, transparent, rgba(139,92,246,0.25), rgba(34,211,238,0.15), transparent)',
        }}
      />
    </div>
  );
}
