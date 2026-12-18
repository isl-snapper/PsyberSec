# PsyberSec — Module 3: File Safety Checker + Metadata Cleaner

Depends on Modules 1 and 2. Imports `ProvidersModule`, `RagModule`, and
`DetectorsModule` (for `ScanHistoryService` reuse) — does not duplicate any
of their logic.

## Hard constraint, read this first

**This module never executes, opens, or interprets an uploaded file as
anything other than raw bytes.** Every check here is static analysis: file
signatures, entropy math, zip-listing inspection, hash computation, and a
hash-only lookup against VirusTotal. Nothing here calls `child_process`,
`eval`, or any API that would run or render the uploaded content. This is a
deliberate project-wide decision (see `GUARD_PROJECT_SPEC.md`) — it's what
makes this feature safe to demo and keeps the actual file content local to
this server.

## What's in this module

### File hashing (`file-hash.service.ts`)
SHA-256, SHA-1, MD5 computed in one pass over the buffer.

### Static analysis (`static-analysis.service.ts`)
No external dependency — implemented directly as byte-signature matching,
Shannon entropy calculation, and OOXML/zip internal-listing inspection for
macro markers. Checked during research: these are the same categories of
signal real static-analysis tools use (magic bytes, entropy for
packed/encrypted payload detection, OLE/ZIP structure for macro presence) —
implemented by hand here rather than via a third-party npm package, since a
hand-written, well-commented version is more defensible in a semester report
and viva than a black-box dependency doing the same thing.

### VirusTotal hash lookup (`virustotal.service.ts`)
Calls `GET /api/v3/files/{sha256}` with only the hash, never the file
itself. Free tier: 500 lookups/day, 4/minute — enforced client-side here
with an in-memory limiter (same process-local caveat as Module 1's
`rate-limit.guard.ts`).

**Known constraint, confirmed during research**: VirusTotal's Public API
terms prohibit commercial use. Fine for this semester project; would need
revisiting (paid tier, or a different provider) if this feature were ever
carried into a real commercial product.

### File safety orchestration (`file-safety.service.ts`)
Combines hash reputation + static analysis + a RAG-generated plain-language
explanation into one verdict. Notably: **a VirusTotal "multiple engines
flagged this as malicious" result can only escalate the final risk level,
never be downgraded by the LLM's text-based judgment** — real antivirus
engine consensus is stronger ground truth than an LLM's inference, and this
asymmetry is intentional (see `reconcileRiskLevel()`'s comments).

`POST /detectors/file-safety/check` — multipart/form-data upload (NOT
JSON — the one controller so far that differs from the rest of the project
in this way, since file content isn't JSON-representable).

### Metadata cleaner (`metadata-cleaner.service.ts`)
Uses `exiftool-vendored` (a real, actively maintained wrapper around the
actual ExifTool binary — chosen over lighter EXIF-only alternatives because
it handles documents/PDFs too, not just JPEG/PNG, matching this project's
"images and documents" scope). Runs entirely locally/offline — no network
call. Operates via short-lived temp files (cleaned up in a `finally` block
even on error) because ExifTool's own interface is file-path based.

- `POST /tools/metadata-cleaner/inspect` — shows what metadata exists,
  without modifying anything (lets the UI show a "here's what we'd remove"
  preview before the user commits).
- `POST /tools/metadata-cleaner/clean` — returns the cleaned file as a
  download, all metadata tags stripped (`-all=` to ExifTool).

## Database/schema changes

No new tables. This module reuses:
- `scan_history` (Module 1) via `ScanHistoryService` (Module 2) for file
  safety scan results.
- `provider_keys` (Module 2) for storing the VirusTotal API key too —
  `ProviderKeysService` was already generic enough to support a third
  provider name (`'virustotal'`) with no changes needed.
- `rag_chunks` (Module 2) — this module adds a 4th corpus name,
  `'malware_patterns'`, to the existing shared vector table. No migration
  needed, just the new corpus value (see updated `rag.types.ts` and
  `corpus-admin.controller.ts` — both re-included above with the addition).

## Still needed before this is actually useful

1. **`malware_patterns` corpus content** — reference text describing known
   malware behavior patterns (MITRE ATT&CK technique descriptions are a
   good public source, same as suggested for Module 2's planning). Seed via
   the same `scripts/seed-corpus.ts` from Module 2:
   `SEED_GEMINI_API_KEY=... npx ts-node scripts/seed-corpus.ts malware_patterns ./data/malware_patterns.jsonl`
2. **A VirusTotal API key** — free, from virustotal.com, saved via
   `POST /providers/virustotal/key` (reuses Module 2's existing endpoint,
   now accepting a third provider name).

## Setup steps

1. Run Modules 1 and 2's setup first.
2. `npm install` — adds `exiftool-vendored` and `multer`'s types (multer
   itself ships inside `@nestjs/platform-express` already, from Module 1).
   First run will download the vendored ExifTool binary for your platform
   as an optional dependency — this requires network access once, at
   install time, not at runtime.
3. No new migrations for this module (see above).
4. Get a free VirusTotal API key from virustotal.com → Profile → API Key,
   save it via `POST /providers/virustotal/key`.
5. Seed the `malware_patterns` corpus (see "Still needed" above).
6. Test file safety check:
   `curl -X POST http://localhost:3000/detectors/file-safety/check -H "Authorization: Bearer <token>" -F "file=@/path/to/test-file" -F "provider=gemini" -F "modelId=gemini-3.5-flash-lite"`
7. Test metadata inspection:
   `curl -X POST http://localhost:3000/tools/metadata-cleaner/inspect -H "Authorization: Bearer <token>" -F "file=@/path/to/photo.jpg"`
8. Test metadata stripping (saves the cleaned file):
   `curl -X POST http://localhost:3000/tools/metadata-cleaner/clean -H "Authorization: Bearer <token>" -F "file=@/path/to/photo.jpg" -o cleaned.jpg`

## Known constraints and gotchas for later modules/sessions

- **Never add file execution/sandboxing to this module.** If a future
  session is tempted to "actually run the file to see what it does" for a
  more thorough check — that's explicitly out of scope (see
  `GUARD_PROJECT_SPEC.md`'s cut-feature list; the original URL/QR sandbox
  idea was replaced by this exact static-only approach for that reason).
- The in-memory VirusTotal rate limiter (`virustotal.service.ts`) is
  process-local, same caveat as Module 1's rate-limit guard — would need a
  shared store (Redis) if ever deployed across multiple instances, which
  this project's scope explicitly defers (see spec: no hosting/CI-CD here).
- `MulterModule`'s file size limit (32 MB) matches VirusTotal's own
  free-tier upload cap for context, even though this service never uploads
  full file bytes to VT — it's a reasonable general ceiling for a local
  demo tool regardless.
- Static analysis findings are heuristic signals, explicitly documented as
  such in both code comments and the findings' own `detail` text (e.g. high
  entropy "is a heuristic signal, not proof on its own") — don't let a
  future edit upgrade a heuristic finding to a definitive claim without
  that same honesty.
