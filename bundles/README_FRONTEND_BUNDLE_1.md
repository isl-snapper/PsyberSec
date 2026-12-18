# PsyberSec Frontend — Bundle 1: Foundation + Auth + Dashboard

## Archetype decision

**Cyberpunk/Neon base, blended with a psychic-neural motif layer.**
Researched fresh references (current cyberpunk dashboard imagery) before
committing — see the chat for what was found. Rather than generic circuit-
board cyberpunk, the recurring visual motif across this app is a **neural
node network** (pulsing synapse connections, scanning/radar sweeps, an iris
motif on the auth page) — this maps "psychic/mind-reading" onto "scanning
for hidden threats," which fits a security tool's actual subject matter
better than straight gaming-cyberpunk would.

Deliberately NOT copying the user-provided ShopScope references (Business/
Data archetype — glass panels, gradient hero figures) since those are a
different register than what was asked for here; their underlying
*competence* (restraint, one hero focal point, tabular numerals) was
carried over, not their visual identity — per the heavy-ui skill's explicit
warning against recoloring/restyling what you were shown.

## Token system

- Base: `#05050a` void, `#0b0b14` surface
- Accents: violet `#8b5cf6` (primary), cyan `#22d3ee` (secondary/data),
  danger red `#ef4444` (RESERVED for dangerous risk verdicts only — never
  decorative, so it keeps its warning weight)
- Type: Space Grotesk (display/headers), Inter (body), JetBrains Mono
  (labels/data/HUD readouts)
- All colors defined ONCE in `src/lib/theme.ts` (JS source of truth) and
  mirrored in `globals.css`'s `:root` block — per the heavy-ui skill's
  mistake #4, never hand-type the same hex in a third place (e.g.
  `NeuralField.tsx`'s canvas context imports from `theme.ts` rather than
  hardcoding its own hex).

## What's in this bundle

### Shared primitives (built with full treatment FIRST, per heavy-ui Step 2)
- `Button` — gradient fill, hover sheen sweep, glow shadow, loading spinner
- `GlassCard` — signature gradient top-edge, optional magnetic tilt
- `Badge` — risk-level color-coded, used everywhere a verdict is shown
- `Input`, `PageSweep` (per-page entrance sweep), `EmptyState` (real, specific,
  not generic), `Skeleton` (shimmer, not a spinner), `AsyncLoader` (the
  distinct radar-ring motif for multi-second LLM calls — reserved for
  Bundle 2's detector pages, included here so it's ready)

### Ambient system
- `NeuralField` — the canvas-based drifting node network, the signature
  "psychic scan" background texture
- `CursorGlow` — cursor-reactive radial glow, bounded per-section

### Layout
- `Sidebar` (desktop) — grouped nav matching the app's actual feature
  taxonomy (Threat Detection / File & Network / Identity), active-item
  glow indicator
- `MobileNav` — hamburger + slide-over drawer, **closed by default** per
  the user's own stated preference, staggered glitch-in entrance per item
- `AppShell` — wraps both, scan-line + grain texture applied globally

### Pages
- `AuthPage` — the heaviest treatment in this bundle (first impression):
  iris/eye illustration (psychic-scan motif), neural field background,
  glitch-in staggered form fields, Google OAuth button wired to Supabase
- `DashboardPage` — hero-metric dominance (one big number, not six equal
  KPI boxes), asymmetric quick-access grid, real empty/loading states,
  ghost-text watermark behind the hero

## Setup

1. `npm install`
2. Copy `.env.example` to `.env`, fill in your local Supabase values
   (same ones Module 1's backend setup used)
3. `npm run dev` — Vite proxies `/api` to `localhost:3000` (the backend)
4. Google OAuth needs its provider enabled in Supabase Studio first (same
   step noted in the backend's Module 1 README) — the frontend code here
   needs no changes once that's done, `signInWithOAuth` handles the whole
   redirect flow

## Known constraints for Bundles 2-5

- **Every new page gets its own `<PageSweep>` instance** mounted at the
  top of the component — this is what makes the entrance re-trigger fresh
  per navigation, not just once globally.
- **Every new action's success/confirmation moment must be visually
  distinct from every other page's** — per heavy-ui's hard rule. Do not
  reuse the iris illustration (auth) or the hero watermark treatment
  (dashboard) as a generic "done" state elsewhere; each detector page in
  Bundle 2 needs its own.
- **Risk-level color mapping lives in `theme.ts`'s `riskColor()` and
  `Badge.tsx`'s `TONE_CLASSES`** — both must be updated together if a
  fourth risk tier is ever added; don't hardcode risk colors a third time
  in a new component.
- `AsyncLoader` is reserved specifically for LLM/RAG calls (Bundle 2) —
  don't reuse it for quick sub-second operations; those should use
  `Skeleton` or a plain small spinner instead.
- The sidebar's nav list and `MobileNav`'s `FLAT_NAV` array are currently
  pointing at routes that don't exist yet (Bundles 2-5 add them to
  `App.tsx`) — clicking them before those bundles land will redirect to
  `/` via the catch-all route, which is expected, not a bug.
