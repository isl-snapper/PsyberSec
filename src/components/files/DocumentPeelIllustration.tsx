// METADATA CLEANER's signature illustration — a document outline with
// small tag/pin icons attached (GPS, camera, author), distinct from File
// Safety's X-ray-slice motif. On successful clean, these icons are what
// visually peels away (see MetadataTagChip's tag-peel animation applied
// to the real field list below — this illustration is the static "before"
// state shown while idle/scanning).

export function DocumentPeelIllustration({ cleaned }: { cleaned: boolean }) {
  return (
    <div className="flex items-center justify-center py-2">
      <svg width="72" height="80" viewBox="0 0 72 80">
        <path
          d="M12 4h32l16 16v52a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4z"
          fill="rgba(5,5,10,0.9)"
          stroke="url(#docGrad)"
          strokeWidth="1.5"
        />
        <path d="M44 4v12a4 4 0 0 0 4 4h12" fill="none" stroke="url(#docGrad)" strokeWidth="1.5" />
        <line x1="16" y1="36" x2="56" y2="36" stroke="rgba(236,72,153,0.25)" strokeWidth="1" />
        <line x1="16" y1="44" x2="48" y2="44" stroke="rgba(236,72,153,0.25)" strokeWidth="1" />

        {/* attached metadata pins — fade out once cleaned */}
        <g style={{ transition: 'opacity 0.4s', opacity: cleaned ? 0.15 : 1 }}>
          <circle cx="54" cy="58" r="7" fill="#ec4899" fillOpacity="0.15" stroke="#ec4899" strokeWidth="1.2" />
          <path d="M54 55v4l2.5 1.5" stroke="#ec4899" strokeWidth="1" fill="none" />
          <circle cx="18" cy="60" r="6" fill="#8b5cf6" fillOpacity="0.15" stroke="#8b5cf6" strokeWidth="1.2" className="neural-node" />
        </g>
        <defs>
          <linearGradient id="docGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ec4899" />
            <stop offset="100%" stopColor="#8b5cf6" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
}
