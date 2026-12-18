import { useId } from 'react';

interface PsyberLogoProps {
  className?: string;
}

export function PsyberLogo({ className = 'h-6 w-6' }: PsyberLogoProps) {
  const uid = useId().replace(/:/g, '');
  const shieldGradId = `ps-shield-${uid}`;
  const psiGradId = `ps-psi-${uid}`;

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={shieldGradId} x1="10" y1="8" x2="54" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#a78bfa" />
          <stop offset="50%" stopColor="#8b5cf6" />
          <stop offset="100%" stopColor="#22d3ee" />
        </linearGradient>
        <linearGradient id={psiGradId} x1="20" y1="16" x2="44" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#67e8f9" />
          <stop offset="100%" stopColor="#e0f2fe" />
        </linearGradient>
      </defs>

      {/* Faceted cyber shield */}
      <path
        d="M32 7L52 15.5V31C52 43.4 43.4 52.6 32 57C20.6 52.6 12 43.4 12 31V15.5L32 7Z"
        fill="rgba(139, 92, 246, 0.16)"
        stroke={`url(#${shieldGradId})`}
        strokeWidth="3.2"
        strokeLinejoin="round"
      />

      {/* Trident psi sigil, matching the login and browser home motif */}
      <path
        d="M32 15.5V48"
        stroke={`url(#${psiGradId})`}
        strokeWidth="3.2"
        strokeLinecap="butt"
      />
      <path
        d="M32 31L23.5 26.5V19.5M32 31L40.5 26.5V19.5"
        stroke={`url(#${psiGradId})`}
        strokeWidth="3.2"
        strokeLinecap="butt"
        strokeLinejoin="miter"
      />
      <path
        d="M27 48H37"
        stroke={`url(#${psiGradId})`}
        strokeWidth="2.8"
        strokeLinecap="butt"
      />

      {/* Barbed prongs and central sigil hub */}
      <path d="M23.5 15.5L26.5 21.5L23.5 19.5L20.5 21.5L23.5 15.5Z" fill="#67e8f9" />
      <path d="M40.5 15.5L43.5 21.5L40.5 19.5L37.5 21.5L40.5 15.5Z" fill="#67e8f9" />
      <path d="M32 11.5L35 17.5L32 15.5L29 17.5L32 11.5Z" fill="#ffffff" />
      <path d="M32 33L35 36L32 39L29 36L32 33Z" fill="#67e8f9" />
    </svg>
  );
}
