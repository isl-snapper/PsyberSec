// FILE SAFETY's signature illustration — a file icon shown as separating
// translucent layers (hash / structure / behavior), the "X-ray slice"
// motif unique to this page per the heavy-ui distinctiveness rule.

export function XrayFileIllustration({ scanning }: { scanning: boolean }) {
  return (
    <div className="flex items-center justify-center py-2">
      <svg width="88" height="72" viewBox="0 0 88 72">
        {/* back layer: entropy/structure */}
        <g
          className={scanning ? 'xray-slice' : ''}
          style={{ '--slice-offset': '-14px' } as React.CSSProperties}
          transform="translate(8, 4)"
        >
          <rect x="0" y="0" width="52" height="64" rx="4" fill="none" stroke="#22d3ee" strokeOpacity="0.35" strokeWidth="1.2" strokeDasharray="3 4" />
        </g>
        {/* middle layer: hash */}
        <g
          className={scanning ? 'xray-slice' : ''}
          style={{ '--slice-offset': '0px', animationDelay: '0.1s' } as React.CSSProperties}
          transform="translate(14, 2)"
        >
          <rect x="0" y="0" width="52" height="64" rx="4" fill="rgba(139,92,246,0.05)" stroke="#8b5cf6" strokeOpacity="0.55" strokeWidth="1.3" />
          <line x1="8" y1="16" x2="44" y2="16" stroke="#8b5cf6" strokeWidth="1" strokeOpacity="0.5" />
          <line x1="8" y1="24" x2="36" y2="24" stroke="#8b5cf6" strokeWidth="1" strokeOpacity="0.4" />
          <line x1="8" y1="32" x2="40" y2="32" stroke="#8b5cf6" strokeWidth="1" strokeOpacity="0.4" />
        </g>
        {/* front layer: the file itself */}
        <g
          className={scanning ? 'xray-slice' : ''}
          style={{ '--slice-offset': '14px', animationDelay: '0.2s' } as React.CSSProperties}
          transform="translate(20, 0)"
        >
          <path d="M4 0h28l16 16v44a4 4 0 0 1-4 4H4a4 4 0 0 1-4-4V4a4 4 0 0 1 4-4z" fill="rgba(5,5,10,0.9)" stroke="url(#fileGrad)" strokeWidth="1.5" />
          <path d="M32 0v12a4 4 0 0 0 4 4h12" fill="none" stroke="url(#fileGrad)" strokeWidth="1.5" />
          <circle cx="24" cy="38" r="3" fill="#ec4899" className="neural-node" />
        </g>
        <defs>
          <linearGradient id="fileGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#8b5cf6" />
            <stop offset="100%" stopColor="#ec4899" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
}
