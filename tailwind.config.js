/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        void: '#000000',
        surface: '#050505',
        'surface-raised': '#0a0a0a',
        hairline: 'rgba(255,255,255,0.08)',
        violet: { DEFAULT: '#8b5cf6', soft: '#a78bfa', dim: '#6d28d9' },
        cyan: { DEFAULT: '#22d3ee', soft: '#67e8f9', dim: '#0e7490' },
        magenta: { DEFAULT: '#ec4899', soft: '#f472b6', dim: '#9d174d' },
        danger: { DEFAULT: '#ef4444', soft: '#f87171', dim: '#991b1b' },
        warn: { DEFAULT: '#f59e0b', soft: '#fbbf24' },
      },
      fontFamily: {
        display: ['"Fraunces"', 'serif'],
        body: ['"Fraunces"', 'serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      backgroundImage: {
        'violet-cyan': 'linear-gradient(135deg, #8b5cf6, #22d3ee)',
        'magenta-violet': 'linear-gradient(135deg, #ec4899, #8b5cf6)',
        'danger-glow': 'radial-gradient(circle, rgba(239,68,68,0.25), transparent 70%)',
      },
      clipPath: {
        hex: 'polygon(4% 0, 96% 0, 100% 15%, 100% 85%, 96% 100%, 4% 100%, 0 85%, 0 15%)',
      },
    },
  },
  plugins: [],
};
