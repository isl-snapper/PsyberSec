# PsyberSec — Project Spec

Semester project for Applications of ICT (BSCS 16, Semester 1). Deadline: 21st December 2026.

A local-first cyber safety app with 10 feature pages. Core goal for User: use this project as a
sandbox to learn real product-building pieces (auth, payments, RAG, local crypto) before building
an actual startup product. Scope is intentionally capped — everything below is picked to be
genuinely buildable solo, not aspirational.

**This file is the source of truth for scope.** If you're a coding agent picking this up: read this
whole file before writing code. Don't add features not listed here. Don't "improve" scope — ask Cal
first if something seems missing or wrong.

---

## Non-negotiable principles

- **Local-first for sensitive content.** Scanned messages, code, files, and logs never leave the
  device or get sent to a third-party API for storage. RAG corpora and vector DB processing happen
  locally.
- **Infra/plumbing is allowed to be networked.** Auth (Firebase/Supabase) and payments (Stripe test
  mode) are implemented here *as learning exercises*, not because the course requires them. They are
  not local-only, and that's fine — they don't touch the sensitive scan data.
- **No hosting, no CI/CD in this project.** This project runs locally only.
- **Never execute untrusted content.** The file scanner does static/metadata analysis only — it
  never runs or opens a scanned file.
- **No raw packet capture.** The Wi-Fi feature uses only passive, no-admin-rights network scanning
  APIs (SSID, encryption type, signal strength, BSSID) — no ARP/MITM packet-level detection.

---

## Pages / features (10 total)

### 1. Scam Message Checker
- Paste an SMS/email/message → classify risk + explain why in plain language
- RAG: retrieve against a corpus of known scam message patterns + local cybercrime advisory text
- Real data: public scam/spam message datasets 

### 2. Code Vulnerability Checker
- Paste a code snippet → RAG retrieves matching CWE/OWASP entries, explains the vulnerability class
- Corpus: CWE database descriptions + OWASP Top 10 writeups (public, well-structured)

### 3. Fake Job Offer Checker
- Paste a job posting/message → flags common freelance scam patterns (upfront payment asks,
  unrealistic pay, stolen portfolio asks)
- Same RAG pipeline/pattern as #1 and #2, different corpus

### 4. File Safety Checker (malicious file detector)
- Upload a file → compute hash, check against VirusTotal/known-bad hash lists, extract
  strings/metadata, flag suspicious patterns (obfuscation, macro auto-exec in documents)
- **Never executes the file.** Static/metadata analysis only — this is what keeps it safe to demo
- RAG: retrieve against known malware behavior patterns (e.g. MITRE ATT&CK technique descriptions)
  to explain *why* something is flagged

### 5. Wi-Fi Safety Checker
- Passive scan of visible networks only — no raw packets, no admin privileges
- Flags: open/WEP/weak encryption, duplicate SSID with different BSSID/security (evil twin
  pattern), unusually strong signal from an unexpected network, BSSID vendor (OUI) lookup mismatch
- Optional: local history log to flag a network that downgraded from WPA2 to open since last seen

### 6. Wi-Fi Speed Test (separate page from #5)
- Download/upload speed test against a known test endpoint, latency/jitter via ping
- Correlates with signal strength data from #5 where available ("weak signal likely explains slow
  speed")
- This is the one feature here that inherently requires network calls to an external test server —
  same category of exception as auth/payments below

### 7. File Metadata Cleaner
- Strip EXIF/location metadata from images and documents before sharing
- Fully local, no network dependency

### 8. Password Vault + TOTP Authenticator
- Local, end-to-end encrypted password storage (AES-256 or ChaCha20 via an audited library — no
  custom crypto)
- Built-in TOTP (2FA) code generation
- Fully local, no sync

### 9. Recon Lookup Tool
- WHOIS, DNS records, SSL/TLS certificate chain inspection, HTTP security header grading
- Uses existing public libraries/APIs for each — no custom protocol implementation needed

### 10. Mini Safe Browser ("final boss" feature)
- Small in-app browser (embedded WebView — platform-appropriate: WKWebView / WebView2 / Mobile if possible)
- Core promise: domain-blocklist-based ad/tracker blocking (EasyList-style filter lists, block
  matching requests before they load)
- Stretch, not guaranteed: DNS-over-HTTPS routing for the browser's traffic, and cookie-level
  blocking — depends on how much control the chosen WebView API actually exposes. Spike this early
  to confirm feasibility before committing to it in the report.

---

## Explicitly cut from scope (don't build these)

- Dark web/breach monitor (HIBP integration) — caveated as optional stretch only, not core
- Permission & tracker auditor (Android-only, platform scope mismatch)
- OS posture/hygiene check — caveated as optional stretch only, not core
- URL/QR sandbox scanner — replaced entirely by the File Safety Checker (#4); sandboxing a live
  browser session was judged too fragile to demo reliably
- Email/phone alias generator — requires owning mail-receiving infrastructure, out of scope
- Phishing simulator, CTF sandbox — content-heavy educational features, cut for time
- Full ARP spoofing / MITM detection — requires raw packet capture + a contrived test network to
  demo; replaced by the passive Wi-Fi checks in #5
- Google Form-based scam data collection — cut; using public datasets only for #1

---

## Learning goals (why pieces are here beyond the rubric)

This project exists partly to de-risk a future real product build. Implement these for real, not as
stubs, so the bugs get found here instead of later:

1. **Auth** — Firebase or Supabase Auth, email/password + one OAuth provider. Learn: email
   verification, password reset tokens, session persistence, token expiry mid-request, rate limiting.
2. **Payments** — Stripe in test mode, a dummy "upgrade" flow. Learn: webhooks, idempotency,
   payment-state vs. app-state desync.
3. **Data layer** — a real managed Postgres/Firestore instance (not SQLite-in-a-folder) + a vector
   DB (pgvector/Qdrant) for the RAG corpora.
4. **Backend architecture** — a real API layer (FastAPI or similar), background job handling for
   embedding/ingestion work, proper env/secrets config.
5. **AI-specific** — streaming LLM responses, per-user rate limiting on LLM calls, a small
   evaluation set (20-30 labeled cases) to check retrieval/generation quality isn't just vibes.
6. **Frontend** — a real component framework (React/Next.js or similar), proper state management,
   a token-based design system (not ad hoc CSS).

Explicitly **not** learned here : hosting/deployment, CI/CD,
custom domains, production monitoring.

---

## UI requirements (apply to every page)

- Desktop-optimized as well as phone
- No emojis anywhere in the UI (buttons, labels, nav, badges, toasts) — text or symbols only. Icons are appreciated like on page drawers
- Avoid generic/templated AI-generated UI look — each page should feel deliberately and distinctly
  designed, not like a default component library output
- Animations and theme should be cyber/hacker based but not overdone in that direction

## Code conventions

- Code always given inline in chat, never written to a file unless explicitly requested
- Changes to existing app code: given as exact "replace this with this" snippets, never full file
  rewrites
- Terminal commands: single one-line commands only, not multi-line scripts or heredocs
