# PsyberSec Frontend — Bundle 2: The Three RAG Text Detectors

Depends on Bundle 1's primitives, ambient system, and layout — nothing
here duplicates those. Builds one tightly-coupled cluster completely (all
three detectors share the "paste → scan → verdict" pattern) per the
heavy-ui skill's page-split rule.

## New reference studied this bundle

The HUD-instrument-panel image you shared: hexagonal/angular panel cuts,
dense radial gauges, magenta+blue duotone, physical-instrument feel. Used
for ATMOSPHERE, not layout — the actual reference is unreadable by its own
admission (your words), so the thing carried over is the *shape language*
(hex-clipped panels, radial gauges with gradient fill-reveal) and the
*magenta as a true third accent*, not the density/illegibility. Every
verdict in this bundle stays legible at a glance by design — a security
tool that's hard to read under stress has failed at its actual job.

## Palette update

Magenta (`#ec4899`) promoted to a core third accent (alongside violet/
cyan), kept DISTINCT from danger red, which still stays reserved for
verdicts only. Added to `theme.ts` (single source of truth) and mirrored
in `tailwind.config.js` / `globals.css` together, per the no-second-hex-
typing rule.

## New shared primitives (built first, full treatment, before the 3 pages)

- `RadialGauge` — risk-colored arc gauge with animated fill-reveal, the
  instrument-panel motif, shared mechanism across all three pages
- `ScanConsole` — the hex-clipped "instrument panel" shell, used ONLY for
  the central scan surface on these three pages (restraint — not applied
  elsewhere, since overusing an angular panel everywhere would just be
  noise)
- `ScanBeamOverlay` — the "actively reading your content" sweep, distinct
  from Bundle 1's `AsyncLoader` (that one signals generic waiting; this
  one specifically overlays the textarea being scanned)
- `MatchedPatternList`, `ModelPicker` (live model list + recommendation
  reasons from the backend, never hardcoded), `VerdictConfetti` (risk-
  colored particle burst on scan completion)
- `detector-store.ts` — shared provider/model selection across all three
  pages (pick once, carries over)

## Distinctiveness per page (per heavy-ui's hard rule)

| Page | Illustration | Accent lead | Textarea style |
|---|---|---|---|
| Scam Message | message bubble with 3 pulsing nodes | violet→magenta | plain prose |
| Code Vulnerability | bracket + code-arrows orbit ring | cyan→violet | monospace, dark |
| Fake Job Offer | briefcase with pulse node | magenta→violet | plain prose |

All three share `VerdictConfetti`/`RadialGauge` as MECHANISM (they're the
same domain — text in, verdict out — so sharing here is coherent, not
corner-cutting) but each page's illustration, accent-lead, and page-sweep
gradient direction are unique.

## API wiring

`detectors-api.ts` calls the real backend routes from Module 2:
`POST /detectors/scam-message/check`, `/code-vuln/check`, `/job-offer/check`,
and `GET /providers/:provider/models`. No mock data in this bundle — the
dashboard's mock history (Bundle 1) is still a placeholder; wiring it to
real history is a Bundle 5 cleanup task once all detectors exist.

## Known constraints for Bundles 3-5

- Don't reuse `VerdictConfetti` or `ScanConsole`'s hex-panel for an
  unrelated domain (e.g. file-safety's own confirmation in Bundle 3 needs
  its OWN distinct motif — a file/document-themed moment, not this
  bubble/bracket/briefcase trio).
- `ModelPicker` and `useDetectorPrefs` are reusable as-is for any future
  page that also calls an LLM provider (e.g. if a later page needs model
  selection) — import, don't reimplement.
- Magenta is now a real third accent — pick one lead color per new page
  (not all three at once) to keep each page individually identifiable, the
  same discipline used across these three.
