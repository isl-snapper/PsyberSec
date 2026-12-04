export function ThreatSigil() {
  return (
    <div className="relative flex items-center justify-center select-none" style={{ width: 340, height: 340 }}>
      <style>{`
        /* ── Continuous animations ───────────────────────────────────── */
        @keyframes ts-pulse   { 0%,100%{ opacity:.45; transform:scale(1); }   50%{ opacity:.85; transform:scale(1.06); } }
        @keyframes ts-pulse2  { 0%,100%{ opacity:.2; }  50%{ opacity:.55; } }
        @keyframes ts-flicker { 0%,92%,100%{ opacity:1; } 93%{ opacity:.4; } 96%{ opacity:.85; } 98%{ opacity:.3; } }
        @keyframes ts-spin    { to{ transform:rotate(360deg); } }
        @keyframes ts-scan    { 0%{ stroke-dashoffset:880; } 100%{ stroke-dashoffset:0; } }
        @keyframes ts-glitch  {
          0%,90%,100%{ clip-path:none; transform:translate(0,0); }
          91%{ clip-path:inset(20% 0 60% 0); transform:translateX(-4px); }
          93%{ clip-path:inset(55% 0 15% 0); transform:translateX(3px); }
          95%{ clip-path:none; transform:translate(0,0); }
        }
        /* ── Entrance & carving animations (center-locked) ──────────── */
        @keyframes ts-aura-in {
          0%  { opacity:0; transform:scale(0.65); }
          60% { opacity:1; transform:scale(1.08); }
          100%{ opacity:1; transform:scale(1); }
        }
        @keyframes ts-ring-in {
          from{ opacity:0; }
          to  { opacity:1; }
        }
        @keyframes ts-carve {
          0%  { stroke-dashoffset:1; opacity:0.35; }
          15% { opacity:1; }
          100%{ stroke-dashoffset:0; opacity:1; }
        }
        @keyframes ts-groove-in {
          0%  { stroke-dashoffset:1; opacity:0; }
          20% { opacity:0.95; }
          100%{ stroke-dashoffset:0; opacity:0.95; }
        }
        @keyframes ts-carve-vibrate {
          0%  { transform:translate(0, 0) scale(1); }
          8%  { transform:translate(-2px, 1.5px) scale(1.01); }
          16% { transform:translate(2.5px, -1.5px) scale(0.995); }
          24% { transform:translate(-2.5px, -1px) scale(1.012); }
          32% { transform:translate(2px, 2px) scale(0.995); }
          40% { transform:translate(-1.5px, -2px) scale(1.008); }
          48% { transform:translate(2.5px, 1px) scale(1); }
          56% { transform:translate(-2px, 1.5px) scale(1.01); }
          64% { transform:translate(1.5px, -1.5px) scale(0.998); }
          72% { transform:translate(-1.5px, 1px) scale(1.006); }
          80% { transform:translate(1.5px, -1px) scale(1); }
          88% { transform:translate(-1px, 0.5px) scale(1.004); }
          94% { transform:translate(0.5px, -0.5px) scale(1); }
          100%{ transform:translate(0, 0) scale(1); }
        }
        @keyframes ts-node-in {
          0%  { opacity:0; transform:scale(0); }
          70% { opacity:1; transform:scale(1.35); }
          100%{ opacity:1; transform:scale(1); }
        }
        @keyframes ts-hub-in {
          from{ opacity:0; transform:scale(0); }
          to  { opacity:1; transform:scale(1); }
        }
        /* ── Class bindings ──────────────────────────────────────────── */
        .ts-pulse    { animation: ts-pulse   3.2s ease-in-out infinite; transform-origin:170px 170px; }
        .ts-pulse2   { animation: ts-pulse2  4.5s ease-in-out infinite 0.4s; }
        .ts-flicker  { animation: ts-flicker 8s   linear infinite; }
        .ts-spin-slow{ animation: ts-spin    22s  linear infinite; transform-origin:170px 170px; }
        .ts-glitch   { animation: ts-glitch  9s   ease-in-out infinite; transform-origin:170px 170px; }
        .ts-scan     { animation: ts-scan    2.4s linear infinite; stroke-dasharray:880; }
      `}</style>

      <svg viewBox="0 0 340 340" width="340" height="340" fill="none"
        style={{ position:'absolute', inset:0 }} aria-hidden>
        <defs>
          <radialGradient id="ts-aura1" cx="50%" cy="50%" r="50%">
            <stop offset="0%"   stopColor="#ef4444" stopOpacity="0.22"/>
            <stop offset="45%"  stopColor="#7c3aed" stopOpacity="0.1"/>
            <stop offset="100%" stopColor="#04030a"  stopOpacity="0"/>
          </radialGradient>
          <radialGradient id="ts-aura2" cx="50%" cy="50%" r="50%">
            <stop offset="0%"   stopColor="#22d3ee" stopOpacity="0.14"/>
            <stop offset="100%" stopColor="#04030a"  stopOpacity="0"/>
          </radialGradient>
          {/* Entrance glow — blazes bright white-violet before lines draw */}
          <radialGradient id="ts-blaze" cx="50%" cy="50%" r="50%">
            <stop offset="0%"   stopColor="#ffffff" stopOpacity="0.55"/>
            <stop offset="30%"  stopColor="#a78bfa" stopOpacity="0.35"/>
            <stop offset="100%" stopColor="#04030a"  stopOpacity="0"/>
          </radialGradient>
          <linearGradient id="ts-trident" x1="170" y1="78" x2="170" y2="298" gradientUnits="userSpaceOnUse">
            <stop offset="0%"   stopColor="#ffffff"/>
            <stop offset="30%"  stopColor="#67e8f9"/>
            <stop offset="70%"  stopColor="#a78bfa"/>
            <stop offset="100%" stopColor="#ec4899"/>
          </linearGradient>
          <filter id="ts-glow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="10" result="b"/>
            <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
          </filter>
          <filter id="ts-glow-hard" x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur stdDeviation="32" result="b"/>
            <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
          </filter>
        </defs>

        {/* ── ENTRANCE BLAZE — ignites at center as carving begins ── */}
        <circle cx="170" cy="188" r="130" fill="url(#ts-blaze)"
          style={{ transformOrigin:'170px 188px', animation:'ts-aura-in 0.45s cubic-bezier(0.22,1,0.36,1) 0.08s both, ts-pulse2 4s ease-in-out 0.6s infinite' }}/>

        {/* ── AMBIENT AURAS ─────────────────────────────────────────────── */}
        <circle cx="170" cy="170" r="160" fill="url(#ts-aura1)"
          style={{ transformOrigin:'170px 170px', animation:'ts-aura-in 0.55s cubic-bezier(0.22,1,0.36,1) 0.15s both, ts-pulse 3.2s ease-in-out 0.75s infinite' }}/>
        <circle cx="170" cy="170" r="110" fill="url(#ts-aura2)"
          style={{ transformOrigin:'170px 170px', animation:'ts-aura-in 0.55s cubic-bezier(0.22,1,0.36,1) 0.22s both, ts-pulse2 4.5s ease-in-out 0.85s infinite' }}/>

        {/* ── ORBIT RING ────────────────────────────────────────────────── */}
        <g className="ts-spin-slow"
          style={{ animation:'ts-ring-in 0.3s ease-out 0.45s both, ts-spin 22s linear 0.75s infinite', transformOrigin:'170px 170px' }}>
          <circle cx="170" cy="170" r="148"
            stroke="rgba(239,68,68,0.18)" strokeWidth="1"
            strokeDasharray="6 18" strokeLinecap="round"/>
        </g>

        {/* Scanning arc */}
        <circle cx="170" cy="170" r="148"
          stroke="rgba(34,211,238,0.35)" strokeWidth="1.5"
          strokeLinecap="round" className="ts-scan"
          style={{ transformOrigin:'170px 170px', animationDelay:'0.75s' }}/>

        {/* Inner faint ring */}
        <circle cx="170" cy="170" r="108"
          stroke="rgba(167,139,250,0.14)" strokeWidth="1"
          style={{ transformOrigin:'170px 170px', animation:'ts-ring-in 0.25s ease-out 0.5s both' }}/>

        {/* ── CARVING VIBRATION GROUP (center-locked) ───────────────────── */}
        <g style={{ transformOrigin:'170px 170px', animation:'ts-carve-vibrate 0.65s linear 0.18s both' }}>

          {/* ── TRIDENT BLOOM — hard glow behind carved lines ────────────── */}
          <g filter="url(#ts-glow-hard)" opacity="0"
            style={{ transformOrigin:'170px 170px', animation:'ts-aura-in 0.35s ease-out 0.2s both' }}>
            <line x1="170" y1="74" x2="170" y2="298" stroke="#a78bfa" strokeWidth="13" strokeLinecap="butt"/>
            <path d="M122 100 L122 162 L170 186 L218 162 L218 100"
              stroke="#22d3ee" strokeWidth="11" strokeLinecap="butt" strokeLinejoin="miter"/>
            <line x1="140" y1="298" x2="200" y2="298" stroke="#ec4899" strokeWidth="11" strokeLinecap="butt"/>
          </g>

          {/* ── RECESSED CARVED GROOVE — dark trench etched into the page ── */}
          <g>
            <line x1="170" y1="74" x2="170" y2="298"
              stroke="#020105" strokeWidth="15" strokeLinecap="butt"
              pathLength="1" strokeDasharray="1"
              style={{ strokeDashoffset:1, animation:'ts-groove-in 0.32s cubic-bezier(0.7,0,0.2,1) 0.18s forwards' }}/>
            <path d="M170 186 L122 162 L122 100"
              stroke="#020105" strokeWidth="15" strokeLinecap="butt" strokeLinejoin="miter"
              pathLength="1" strokeDasharray="1"
              style={{ strokeDashoffset:1, animation:'ts-groove-in 0.28s cubic-bezier(0.7,0,0.2,1) 0.38s forwards' }}/>
            <path d="M170 186 L218 162 L218 100"
              stroke="#020105" strokeWidth="15" strokeLinecap="butt" strokeLinejoin="miter"
              pathLength="1" strokeDasharray="1"
              style={{ strokeDashoffset:1, animation:'ts-groove-in 0.28s cubic-bezier(0.7,0,0.2,1) 0.38s forwards' }}/>
            <line x1="140" y1="298" x2="200" y2="298"
              stroke="#020105" strokeWidth="13" strokeLinecap="butt"
              pathLength="1" strokeDasharray="1"
              style={{ strokeDashoffset:1, animation:'ts-groove-in 0.18s cubic-bezier(0.7,0,0.2,1) 0.58s forwards' }}/>
          </g>

          {/* ── TRIDENT LINES — carved out symmetrically with sharp edges ─ */}
          <g filter="url(#ts-glow)" className="ts-glitch ts-flicker"
            style={{ animationDelay:'1.2s, 1.2s' }}>

            {/* Shaft — carves from tip downward */}
            <line x1="170" y1="74" x2="170" y2="298"
              stroke="url(#ts-trident)" strokeWidth="9" strokeLinecap="butt"
              pathLength="1" strokeDasharray="1"
              style={{ strokeDashoffset:1, animation:'ts-carve 0.32s cubic-bezier(0.7,0,0.2,1) 0.2s forwards' }}/>

            {/* Left & Right Arms — sharp angular mitered prongs from center */}
            <path d="M170 186 L122 162 L122 100"
              stroke="url(#ts-trident)" strokeWidth="9"
              strokeLinecap="butt" strokeLinejoin="miter"
              pathLength="1" strokeDasharray="1"
              style={{ strokeDashoffset:1, animation:'ts-carve 0.28s cubic-bezier(0.7,0,0.2,1) 0.4s forwards' }}/>
            <path d="M170 186 L218 162 L218 100"
              stroke="url(#ts-trident)" strokeWidth="9"
              strokeLinecap="butt" strokeLinejoin="miter"
              pathLength="1" strokeDasharray="1"
              style={{ strokeDashoffset:1, animation:'ts-carve 0.28s cubic-bezier(0.7,0,0.2,1) 0.4s forwards' }}/>

            {/* Crossbar */}
            <line x1="140" y1="298" x2="200" y2="298"
              stroke="url(#ts-trident)" strokeWidth="7" strokeLinecap="butt"
              pathLength="1" strokeDasharray="1"
              style={{ strokeDashoffset:1, animation:'ts-carve 0.18s cubic-bezier(0.7,0,0.2,1) 0.6s forwards' }}/>

            {/* Sharp barbed spearhead tips — lock in as each carve finishes */}
            <polygon points="122,80 131,106 122,99 113,106" fill="#67e8f9"
              style={{ filter:'drop-shadow(0 0 10px #22d3ee)',
                animation:'ts-node-in 0.2s cubic-bezier(0.34,1.56,0.64,1) 0.65s both',
                transformOrigin:'122px 100px' }}/>
            <polygon points="218,80 227,106 218,99 209,106" fill="#67e8f9"
              style={{ filter:'drop-shadow(0 0 10px #22d3ee)',
                animation:'ts-node-in 0.2s cubic-bezier(0.34,1.56,0.64,1) 0.65s both',
                transformOrigin:'218px 100px' }}/>
            <polygon points="170,52 181,82 170,74 159,82" fill="#ffffff"
              style={{ filter:'drop-shadow(0 0 14px #fff)',
                animation:'ts-node-in 0.22s cubic-bezier(0.34,1.56,0.64,1) 0.22s both',
                transformOrigin:'170px 74px' }}/>
          </g>

          {/* Sharp diamond centre hub — locks in last */}
          <polygon points="170,218 180,230 170,242 160,230"
            fill="#04030a" stroke="rgba(34,211,238,0.65)" strokeWidth="1.5" strokeLinejoin="miter"
            style={{ animation:'ts-hub-in 0.2s cubic-bezier(0.34,1.56,0.64,1) 0.72s both',
              transformOrigin:'170px 230px' }}/>
          <polygon points="170,224 175,230 170,236 165,230" fill="#22d3ee"
            className="ts-pulse2"
            style={{ filter:'drop-shadow(0 0 6px #22d3ee)',
              animation:'ts-hub-in 0.15s cubic-bezier(0.34,1.56,0.64,1) 0.78s both, ts-pulse2 4.5s ease-in-out 1.0s infinite',
              transformOrigin:'170px 230px' }}/>
        </g>
      </svg>
    </div>
  );
}
