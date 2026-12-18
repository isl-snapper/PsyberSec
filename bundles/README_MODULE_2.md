# PsyberSec — Module 2: Providers, RAG core, and the three text detectors

Depends on Module 1 (Supabase auth, Drizzle, shared schema/utilities). Do not
duplicate anything from Module 1 — import from it.

## What's in this module

### LLM provider layer (`src/providers/`)
- `provider.types.ts` — the shared `LlmProvider` interface every provider
  implements. Any detector or future module calls through
  `ProviderRegistryService`, never a concrete provider class directly.
- `gemini-provider.service.ts` and `openrouter-provider.service.ts` — real
  implementations, including live model listing and a documented
  recommendation heuristic for each (NOT a hardcoded "best model" name —
  see each file's comments for why that would go stale).
- `provider-keys.service.ts` — stores the user's own Gemini/OpenRouter API
  keys, AES-256-GCM encrypted at rest using the same key-derivation pattern
  Module 5's password vault will reuse.
- `provider-keys.controller.ts` — `POST /providers/:provider/key` to save a
  key, `GET /providers/:provider/models` to fetch the live, recommendation-
  sorted model list for whichever provider the user has configured.

### RAG core (`src/rag/`)
- One shared pipeline (`rag-pipeline.service.ts`) used by all three
  detectors below — embedding (always via Gemini, see
  `embedding.service.ts` for why), pgvector similarity search
  (`vector-store.service.ts`), prompt assembly, and JSON-response parsing
  with a fail-toward-caution default.
- One shared vector table (`rag_chunks`), logically partitioned by a
  `corpus` column rather than three separate tables.
- `corpus-seed.service.ts` + `scripts/seed-corpus.ts` — the MECHANISM for
  loading reference data into a corpus. The actual content is not included
  here (see "Still needed" below).

### Detectors (`src/detectors/`)
Three thin services/controllers, each supplying its own system prompt and
corpus name to the shared RAG pipeline:
- `POST /detectors/scam-message/check`
- `POST /detectors/code-vuln/check`
- `POST /detectors/job-offer/check`

All three also write a (truncated, non-sensitive) summary to `scan_history`
via `ScanHistoryService` — shared across detectors so the "never store full
raw scanned content" rule lives in exactly one place.

## Still needed before these detectors are actually useful

This module builds the MACHINERY. It does not include the reference content
each corpus needs:

1. **scam_messages corpus**: real scam SMS/email examples. Per the project
   spec, this uses public datasets only (no live data collection form was
   cut from scope). Source candidates to pull from: public SMS spam/phishing
   datasets, PTA/FIA-style cybercrime advisory text.
2. **code_vulnerabilities corpus**: CWE database entry descriptions + OWASP
   Top 10 category writeups. Both are public, well-structured text — a
   reasonable next step is scraping/copying a representative subset (not all
   ~900+ CWE entries; the most common ~30-50 relevant to web/app code is
   plenty) into JSONL and running it through `scripts/seed-corpus.ts`.
3. **job_offers corpus**: known freelance scam pattern descriptions. Less of
   an existing public dataset for this one — likely needs to be written by
   hand as a set of pattern descriptions (e.g. "upfront payment for
   equipment/training", "overpayment + refund request", "contact moved off
   platform immediately after first message").

Each corpus needs maybe 30-100 good chunks to be useful — quality and
diversity of examples matters more than raw volume.

## Setup steps

1. Run Module 1's setup first if not already done.
2. `npm install` (this module adds no new npm dependencies beyond what
   Module 1 already included — everything here uses Node's built-in
   `fetch` rather than provider SDKs, to keep behavior/streaming fully
   under our own control).
3. Add `supabase/migrations/00000000000004_provider_keys.sql` and
   `00000000000005_rag_chunks.sql` — run `npx supabase db reset` to apply.
4. `npx supabase gen types typescript --local > src/supabase/database.types.ts`
   again, since two new tables now exist.
5. Get a free Gemini API key from Google AI Studio
   (https://aistudio.google.com/apikey) and an OpenRouter API key from
   https://openrouter.ai/keys.
6. Save them via the app once the frontend exists, or directly for testing:
   `curl -X POST http://localhost:3000/providers/gemini/key -H "Authorization: Bearer <token>" -H "Content-Type: application/json" -d '{"apiKey":"..."}'`
7. Confirm the live model list works:
   `curl http://localhost:3000/providers/gemini/models -H "Authorization: Bearer <token>"`
   — should return a list with `gemini-3.5-flash-lite` marked
   `"recommended": true` if it's present in your account's available models.
8. Gather reference content for each corpus (see "Still needed" above),
   save as JSONL, then:
   `SEED_GEMINI_API_KEY=... npx ts-node scripts/seed-corpus.ts scam_messages ./data/scam_messages.jsonl`
   (repeat for the other two corpora)
9. Check seeding worked: `GET /rag/corpus/scam_messages/count`
10. Test a detector end-to-end:
    `curl -X POST http://localhost:3000/detectors/scam-message/check -H "Authorization: Bearer <token>" -H "Content-Type: application/json" -d '{"content":"...", "provider":"gemini", "modelId":"gemini-3.5-flash-lite"}'`

## Important constraints and gotchas for later modules/sessions

- **Embeddings always use Gemini**, regardless of which provider the user
  picked for generation. A Gemini key is therefore always required, even
  for an OpenRouter-only user. This is documented in
  `embedding.service.ts` — don't "fix" this by trying to add
  OpenRouter-based embeddings without re-embedding the entire existing
  corpus, since vectors from different embedding models aren't comparable.
- **Model recommendations are computed live, never hardcoded.** If a future
  module/session is tempted to hardcode "gemini-3.5-flash-lite is the best
  model" as a constant — don't. Model lineups and retirements change
  (confirmed directly during this module's research). The heuristic
  functions in each provider service are where that logic belongs.
- **`RagPipelineService.assess()` defaults to "suspicious" on any ambiguity**
  (unparseable model JSON, unrecognized risk level) rather than "safe" —
  this is deliberate fail-safe behavior for a security tool and should be
  preserved in any future edits.
- API keys are encrypted with a key derived from `VAULT_MASTER_KEY_SALT`
  (Module 1's env var). If that value is ever lost/rotated without a
  migration plan, every stored provider key becomes permanently
  undecryptable — treat it with the same care as a database password.
