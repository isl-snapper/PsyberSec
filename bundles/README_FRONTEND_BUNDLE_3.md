# PsyberSec Frontend — Bundle 3: File Safety + Metadata Cleaner

Depends on Bundles 1-2's primitives (`Button`, `GlassCard`, `Badge`,
`ScanConsole`, `RadialGauge`, `ModelPicker`, `AsyncLoader`, etc.) — nothing
duplicated. Built as one tightly-coupled cluster since both pages take a
file as input and share a `DropZone` mechanism, per the page-split rule.

## Distinctiveness — new motifs, not reused from Bundle 2

| Page | Illustration | Confirmation moment | Accent lead |
|---|---|---|---|
| File Safety | X-ray slice reveal (file layers separating to show hash/structure) | `RadialGauge` (same mechanism as detectors — appropriate here, still a risk verdict) | violet→magenta |
| Metadata Cleaner | Document with attached GPS/camera "tag pins" | **Tag-peel-away** — fields visually fly off the list on strip, a NEW motif, not reused from Bundle 2's confetti burst | magenta→violet |

Per heavy-ui's hard rule: Metadata Cleaner's confirmation is deliberately
NOT another particle burst — a directed peel-away (each tag chip flies off
at a random vector/rotation) reads as "removing specific things" rather
than "a generic success," which fits what's actually happening better.

## New shared primitives (file-specific, built first)

- `DropZone` — drag/drop + click-to-browse, used identically by both pages
  (genuinely the same mechanism — file input — so sharing here is
  appropriate, not corner-cutting)
- `XrayFileIllustration`, `DocumentPeelIllustration` — the two pages' own
  illustrations
- `HashRow` (copy-to-clipboard hash display), `EntropyMeter` (visual gauge
  over a bare number, color-shifts to warning above 7.5 bits/byte — per
  the technique library's "gauges over bare numbers" rule), `StaticFindingsList`
  (severity-colored, real content not a generic box)
- `MetadataTagChip` — the thing that performs the tag-peel animation

## Behavior notes

- **File Safety never executes the uploaded file** — the frontend doesn't
  preview, render, or open it in any way either; it only displays the
  backend's hash/structure/reputation analysis. Matches the backend's own
  hard constraint from Module 3.
- **Metadata Cleaner is two-step by design**: Inspect (non-destructive,
  shows what's there) then Strip & Download (destructive, triggers the
  peel animation then a browser download) — mirrors the backend's own
  `/inspect` vs `/clean` route split, so the UI never strips something the
  user hasn't seen first.
- VirusTotal result section on File Safety only renders when
  `virusTotal.found` is true — if the user hasn't configured a VirusTotal
  key yet (Bundle 5's Settings page), this section simply doesn't appear,
  matching the backend's graceful-degradation design rather than showing
  an error for an optional feature.

## Known constraints for Bundles 4-5

- `DropZone` is now a shared, reusable primitive — if a future page needs
  file upload (none currently planned, but worth knowing), reuse it rather
  than rebuilding.
- The tag-peel and x-ray-slice motifs are RESERVED for these two pages —
  don't reuse either for Bundle 4/5's confirmation moments; each remaining
  page (Wi-Fi, Recon, Vault) still needs its own distinct motif.
