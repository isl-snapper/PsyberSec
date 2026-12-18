# AGENTS.md — PsyberSec Guide for Coding Agents

This file documents the project architecture, conventions, and known gotchas to help future coding agents work quickly and avoid common pitfalls.

---

## 1. Tech Stack & Project Structure

- **Frontend**: React 18, TypeScript 6, Vite, Tailwind CSS, React Router v6, Zustand (`zustand/middleware` persist), `lucide-react` (`^0.383.0`).
- **Backend**: NestJS 12, Drizzle ORM, PostgreSQL, Supabase Auth, ExifTool, libsodium, Stripe (`src/` shares both frontend and backend directories).
- **Entry & Config**:
  - Frontend entry: `src/main.tsx` → `src/App.tsx`
  - Backend entry: `src/main.ts` → `src/app.module.ts`
  - TypeScript configs: `tsconfig.frontend.json` (frontend), `tsconfig.backend.json` (backend), `tsconfig.json`
  - Global styles & CSS variables: `src/styles/globals.css`, `tailwind.config.js`, `index.html`

### Key Frontend Directories
- `src/components/layout/`: `TopNav.tsx`, `AppShell.tsx`, `Sidebar.tsx`, `MobileNav.tsx`
- `src/components/canvas/`: Animated backgrounds (`DotMatrixCanvas.tsx`, `GlobalCanvas.tsx`, etc.)
- `src/components/cyber/`, `src/components/primitives/`, `src/components/dashboard/`, `src/components/auth/`
- `src/pages/`: `home/`, `auth/`, `dashboard/`, `detectors/`, `files/`, `recon/`, `settings/`, `vault/`, `wifi/`, `placeholder/`
- `src/lib/`: `auth-store.ts`, `appearance-store.ts`, `supabase.ts`, `settings-api.ts`, `clsx.ts`, `theme.ts`

---

## 2. Navigation, Routing & Theme Scoping

### Top-Level Architecture (`src/App.tsx`, `src/components/layout/TopNav.tsx`)
`TopNav` (`sticky top-0 z-40 h-14`) is always rendered at the top with four buttons:
1. **Home** (`/`) → `HomePage` (`src/pages/home/HomePage.tsx`), dark-only with `DotMatrixCanvas` (`theme="dark"`).
2. **PSY** (`/psy/*`) → `PsyWorkspace` (starts at `AuthPage` if `!session && !guest`, then renders `AppShell` + `Sidebar` + `MobileNav` + all PSY modules).
3. **Settings** (`/settings`) → `SettingsPage` (`src/pages/settings/SettingsPage.tsx`), promoted from the left nav to `TopNav`.
4. **Placeholder** (`/placeholder`) → `PlaceholderPage` (`src/pages/placeholder/PlaceholderPage.tsx`), blank reserved route for future features.

Legacy direct paths (e.g. `/scam-message`, `/vault`, `/recon`) redirect into `/psy/*`.

### Appearance Settings Scope
- `useAppearance` (`src/lib/appearance-store.ts`) stores `canvas` and `theme` (`'dark' | 'bright'`).
- **Important**: `AppShell.tsx` applies `theme-bright` / `theme-dark` to `document.documentElement` **only while `/psy/*` is mounted** and resets `documentElement` back to `theme-dark` on unmount. Do not apply `theme-bright` globally outside `AppShell`, as appearance settings are intentionally scoped to the PSY portion.

### Layout & Z-Index Layering
- `TopNav`: `sticky top-0 z-40 h-14` (`3.5rem`).
- `Sidebar`: `fixed top-14 bottom-0 left-0 z-20` — keep `top-14` (not `inset-y-0`) so it does not overlap `TopNav`.
- `MobileNav`: header is `sticky top-14 z-30`, slide-over drawer is `z-50`.
- Full-viewport pages rendered under `TopNav` (`HomePage`, `AuthPage`, `SettingsPage`, `PlaceholderPage`, `AppShell`) should use `min-h-[calc(100vh-3.5rem)]` instead of `min-h-screen` to prevent an extra `56px` scroll.

---

## 3. Build & Verification Commands

- **Dev server (frontend)**: `npm run dev`
- **Frontend type-check + build**: `npm run build:frontend` (`tsc -p tsconfig.frontend.json && vite build`)
- **Backend build**: `npm run build:backend` (`nest build`)
- **Full build**: `npm run build`

---

## 4. Difficulties Encountered & Gotchas for Future Agents

1. **TypeScript 6 (`typescript@^6.0.0`) strictness with `useRef` in nested functions**:
   - In `src/components/auth/CodeStreamCanvas.tsx`, `const canvas = ref.current; if (!canvas) return;` did **not** narrow `canvas` inside nested `function spawn()`, `resize()`, `init()`, and `draw()` declarations, causing `TS18047: 'canvas' is possibly 'null'`.
   - **Fix**: Assign an explicitly typed constant after the guard (`const canvas: HTMLCanvasElement = canvasEl;`).
2. **`lucide-react` version (`^0.383.0`)**:
   - Newer Lucide icon names (e.g., `SquareDashed`) do not exist in `0.383.0` and will fail `tsc` with `TS2305`. Check existing imports or use icons available in `0.383.0` (e.g., `Box`, `Layers`, `ShieldAlert`).
3. **CRLF line endings on Windows**:
   - Many files in the repo use CRLF (`\r\n`). Multi-line string replacements can fail if whitespace/line endings mismatch. Read the exact target block first or keep edit targets focused.
4. **Supabase unconfigured / Guest Mode**:
   - `src/lib/supabase.ts` exports `isSupabaseConfigured`. In `src/lib/auth-store.ts`, guard `supabase.auth.signOut()` with `if (isSupabaseConfigured)` so Guest Mode (`enterGuestMode`) works cleanly when `.env` does not have Supabase credentials.
5. **CSS overrides in `src/styles/globals.css`**:
   - `globals.css` uses `!important` rules on `html:not(.theme-bright)` and `html.theme-bright` for utility classes like `.bg-void`, `.bg-surface`, and `aside`. Check `globals.css` before assuming a Tailwind background utility is broken.
6. **Windows PowerShell search**:
   - `Select-String -Path src\**\*.tsx` does not recurse `**` in Windows PowerShell 5.1. Use `Get-ChildItem -Recurse -Filter *.tsx src | Select-String -Pattern '...'` instead.
