# PsyberSec — Module 4: Wi-Fi Safety + Speed Test + Recon Tool

Depends on Module 1 (auth, Drizzle, shared schema, rate-limit guard). No
dependency on Modules 2/3's RAG or file-safety code — this module is fully
standalone aside from shared foundation pieces.

## Read this first: the Wi-Fi scanning reality check

Research for this module found that **a full nearby-network scan without
elevated privileges is only genuinely possible on Windows**:

| Platform | Full scan (nearby networks) | Current connection only |
|---|---|---|
| Windows | **Works, no admin needed** (`netsh wlan show networks mode=bssid`) | Works |
| macOS | Requires Location Services permission, grantable only to a signed app bundle — not achievable from a server process. `airport` is fully removed since Sonoma 14.4; its replacement `wdutil` needs sudo too. | Works (`networksetup`, no sudo) |
| Linux | `iwlist scan` only returns the current connection without `sudo` — full list requires root. | Works (`iwconfig`, no sudo) |

This is a confirmed **current OS platform restriction**, not a library
limitation or something a better npm package solves. Given that, this
module was deliberately built with two honest tiers rather than one
feature that silently only half-works:

- **Full-scan mode** — evil-twin/duplicate-SSID detection, works
  unprompted on Windows. On macOS/Linux, attempting it returns a clear
  `FullScanUnavailableError` with the reason, rather than an empty list
  that looks like "no networks found" or a faked result.
- **Current-connection-only mode** — weak-encryption flagging and the
  speed-test correlation, works identically on every OS with zero
  privileges.

**Do not "fix" this by adding a privilege-escalation prompt, a native
helper binary, or a packaged app-bundle workaround** unless that becomes a
deliberate, scoped decision — it's out of scope for this semester project
(see `GUARD_PROJECT_SPEC.md`: no raw packet capture / no admin-rights
features was an explicit cut).

## What's in this module

### Wi-Fi safety (`src/wifi/`)
- `platform-scan.util.ts` — all OS-specific shell-out logic, isolated here
  so the rest of the module speaks only in typed `WifiNetworkObservation[]`.
- `wifi-safety.service.ts` — evaluates weak/open encryption, and (full-scan
  mode only) duplicate-SSID/evil-twin detection by comparing BSSIDs,
  security types, and signal spread across networks sharing an SSID.
- `wifi-history.service.ts` — local per-user history of networks connected
  to, used for the security-downgrade check ("this network used to be
  WPA2, now it's open"). Stores network metadata (SSID/BSSID/security),
  not scanned content — a different category from the local-first
  principle governing scanned messages/files.
- `GET /wifi/safety/check`

### Speed test (`src/wifi/speed-test.service.ts`)
Uses Cloudflare's free, public, no-API-key `speed.cloudflare.com/__down`
and `/__up` endpoints (confirmed during research as the real service
backing their own speedtest.cloudflare.com page and npm package — called
directly via `fetch` here rather than depending on their browser-oriented
SDK). Correlates result with current Wi-Fi signal strength from the safety
check for a combined insight.
`GET /wifi/speed-test/run`

### Recon tool (`src/recon/`)
Four independent, parallelized checks against a domain/URL:
- `whois.service.ts` — via `whois-json` (a maintained wrapper, not a
  hand-rolled WHOIS protocol client — implementing WHOIS's per-TLD referral
  server behavior from scratch wasn't worth it for this scope).
- `dns-lookup.service.ts` — Node's built-in `dns` module (A, AAAA, MX, NS,
  TXT). No dependency.
- `ssl-inspector.service.ts` — Node's built-in `tls` module, walks the
  actual certificate chain via `getPeerCertificate(true)` and
  `.issuerCertificate`. No dependency.
- `security-headers.service.ts` — checks for the standard
  security-relevant headers (HSTS, CSP, X-Content-Type-Options,
  X-Frame-Options, Referrer-Policy, Permissions-Policy), same category set
  tools like securityheaders.com grade against. No dependency.
- `GET /recon/lookup?target=example.com`

A failure in any ONE of the four recon checks (WHOIS servers are
notoriously inconsistent) never blocks the other three — they run via
`Promise.all` and each has its own internal try/catch degrading
gracefully.

## Database/schema changes

One new table: `wifi_observations` (Wi-Fi connection history, per-user, row
level security enabled). No changes to existing tables.

## Setup steps

1. Run Module 1's setup first (this module doesn't need Modules 2/3).
2. `npm install` — adds `whois-json` (+ its types). `exiftool-vendored` and
   `multer` were already added in Module 3; harmless if already present.
3. Add `supabase/migrations/00000000000006_wifi_observations.sql`, then
   `npx supabase db reset`.
4. `npx supabase gen types typescript --local > src/supabase/database.types.ts`
5. Test Wi-Fi safety check:
   `curl http://localhost:3000/wifi/safety/check -H "Authorization: Bearer <token>"`
   — on Windows, expect `"mode": "full-scan"`; on macOS/Linux, expect
   `"mode": "current-connection-only"` with `fullScanUnavailableReason`
   explaining why (this is CORRECT behavior, not a bug).
6. Test speed test:
   `curl http://localhost:3000/wifi/speed-test/run -H "Authorization: Bearer <token>"`
   (takes a few seconds — it's moving real data).
7. Test recon tool:
   `curl "http://localhost:3000/recon/lookup?target=example.com" -H "Authorization: Bearer <token>"`

## Known constraints and gotchas for later modules/sessions

- **Never silently fall back to faked/simulated Wi-Fi scan data.** If
  `scanNearbyNetworks()` throws `FullScanUnavailableError`, that error and
  its `.reason` must reach the frontend so the UI can show an honest
  message — swallowing it and returning an empty array would look
  indistinguishable from "no networks found," which is actively misleading
  for a security tool.
- The evil-twin detection heuristic (`wifi-safety.service.ts`) flags
  duplicate SSIDs with *either* differing security types *or* a signal
  spread over 40 percentage points — both are heuristics, not proof (the
  code comments say so deliberately; keep that framing in any edits).
- `whois-json`'s underlying `whois` package follows referral servers
  per-TLD and can occasionally be slow or rate-limited by the registry
  itself — this is normal, not a bug to "fix" by retrying aggressively
  (which risks the lookup being blocked by that TLD's WHOIS server).
- The Cloudflare speed test endpoints are a real external network
  dependency — same documented exception category as Module 2's LLM calls
  and Module 3's VirusTotal lookups (see those READMEs' "local-first"
  notes). This is infrastructure/measurement traffic, not user content.
