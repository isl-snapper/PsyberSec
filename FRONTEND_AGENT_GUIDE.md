# PsyberSec Frontend Guide for Coding Agents

Use this guide to locate the right frontend files and understand the boundaries around them before editing. Keep changes focused on the requested feature. The root `README.md` covers installation and running the app.

## Frontend stack

- React 18 with TypeScript 6
- Vite 5
- Tailwind CSS 3 plus shared styles in `src/styles/globals.css`
- React Router 6; the router is created once in `src/main.tsx`
- Zustand 4 for shared state; persisted stores use `zustand/middleware`
- `lucide-react` 0.383 for icons
- `@/*` resolves to `src/*`

The frontend and NestJS backend share the `src/` directory. Frontend type checking uses `tsconfig.frontend.json`; its include list covers `src/App.tsx`, `src/main.tsx`, component and page TSX files, `src/lib/**/*.ts`, and CSS under `src/styles/`. Put new UI under `src/pages/` or `src/components/`, and browser-safe shared TypeScript under `src/lib/`.

## Find the right files

| If you are changing… | Start here |
| --- | --- |
| Global routes, page loading, legacy redirects | `src/App.tsx` |
| Router setup, global stylesheet entry | `src/main.tsx` |
| Always-visible top navigation | `src/components/layout/TopNav.tsx` |
| PSY workspace shell, sidebar, mobile navigation | `src/components/layout/AppShell.tsx`, `Sidebar.tsx`, `MobileNav.tsx` in `src/components/layout/` |
| Dashboard | `src/pages/dashboard/DashboardPage.tsx`; supporting visuals in `src/components/dashboard/` |
| Scam, code, and job-offer checkers | `src/pages/detectors/`; shared detector UI in `src/components/detectors/` |
| File scan and metadata cleaning | `src/pages/files/`; shared UI in `src/components/files/` |
| Wi-Fi safety and speed test | `src/pages/wifi/`; shared gauge in `src/components/wifi/` |
| Recon lookups | `src/pages/recon/` |
| Password vault and TOTP | `src/pages/vault/` |
| Safer browser | `src/pages/browser/`, `src/components/browser/`, `src/lib/browser-*.ts` |
| Landing page, auth, settings | `src/pages/home/`, `src/pages/auth/`, `src/pages/settings/` |
| API requests from the UI | `src/lib/` files such as `api-client.ts`, `detectors-api.ts`, `wifi-api.ts`, and `vault-api.ts` |
| Shared stores and appearance | `src/lib/` (`auth-store.ts`, `appearance-store.ts`, `detector-store.ts`) |
| Global tokens, theme rules, reusable effects | `src/styles/globals.css`, `tailwind.config.js` |

Backend modules also live under `src/` (for example `src/wifi/` and `src/vault/`). Frontend UI belongs in `src/pages/`, `src/components/`, or browser-safe utilities in `src/lib/`; do not import backend services into the browser bundle.

## Routes and layout boundaries

- `TopNav` is rendered for all routes in `src/App.tsx` and is sticky at the top (`top-0`, `z-40`, `h-14`).
- `/` renders the landing page.
- `/psy/*` is the authenticated or guest workspace. Its nested pages are registered inside `PsyWorkspace` in `src/App.tsx` and use `AppShell`, `Sidebar`, and `MobileNav`.
- `/settings` and `/browser` are separate top-level pages outside `/psy/*`.
- Legacy direct tool paths redirect to their `/psy/...` equivalents. Update those redirects if a tool route changes.
- Full-page content below `TopNav` should account for the 3.5rem header. Prefer `min-h-[calc(100vh-3.5rem)]` (or the matching fixed-height utility when the design needs it) over `min-h-screen` on that content root.
- Sidebar positioning starts at `top-14`; keep it below the top navigation. Mobile navigation uses its own header and drawer.

`AppShell.tsx` applies `theme-bright` or `theme-dark` to the document root only while `/psy/*` is mounted, then resets to dark on unmount. Keep appearance changes in that workspace boundary; standalone routes such as `/`, `/settings`, and `/browser` stay dark.

## Product scope and UI direction

PsyberSec is a local-first cyber safety app. Its frontend surfaces are:

- Scam-message, code-vulnerability, and fake-job-offer checks
- Static file safety analysis and metadata cleaning
- Passive Wi-Fi safety checks and a speed test
- Recon lookups
- Password vault and TOTP authenticator
- A safer in-app browser

Keep sensitive scan content local to the intended feature flow; do not add third-party storage or send it to an external AI/provider without explicit product direction. Auth, billing, and some lookup or speed-test integrations may use network services. Preserve the existing per-feature API boundary in `src/lib/`.

The visual direction is a dark cyber interface with violet/cyan accents, restrained animation, and page-specific layouts. Use the existing Tailwind tokens (`void`, `surface`, `violet`, `cyan`, `magenta`, `danger`, `warn`) and shared primitives before introducing new styling systems. The shared body font is Fraunces; `font-mono` suits technical values and status text. Use icons or text instead of emoji in interface copy.

## Existing frontend gotchas

- **Do not add another router.** `src/main.tsx` already wraps the app in `BrowserRouter`.
- **Respect the route split.** `/psy/*` has auth, sidebar, mobile navigation, and appearance settings; `/settings` and `/browser` do not inherit those workspace behaviors.
- **Use Vite environment variables.** Frontend configuration comes from `import.meta.env.VITE_*`; never reference `process.env` in browser code. Keep secret keys out of `VITE_*` variables.
- **Keep Node-only modules on the backend.** Do not import `fs`, `path`, `child_process`, `net`, `http`, or other Node built-ins into frontend files.
- **Tailwind backgrounds have global overrides.** `globals.css` applies `!important` rules to some background utilities under dark and bright themes. Check that file before changing a background that appears ineffective.
- **TypeScript 6 closure narrowing.** A nullable `ref.current` value may not remain narrowed inside nested functions. After a null guard, assign an explicitly typed constant or pass the value as a parameter.
- **Check installed Lucide names.** This project uses `lucide-react` `^0.383.0`; newer icon names may not exist in this version.
- **Keep custom UI accessible.** Use semantic buttons and links, visible focus states, labels for controls, and accessible names for icon-only actions.

## Change workflow

1. Locate the route, page component, shared UI, state, and API client involved before editing.
2. Reuse existing primitives and visual tokens; keep new state local unless multiple parts of the UI need it.
3. Keep the change within the requested scope and avoid unrelated cleanup or new dependencies.
4. The frontend build command is `npm run build:frontend`. Follow the task instructions about whether to run checks; do not run tests by default.
