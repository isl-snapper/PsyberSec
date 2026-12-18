# Browser proxy module (Modules 1 & 3)

## `GET /api/browser/proxy`

    GET /api/browser/proxy?url=<target>&rtype=<resourceType>&doc=<documentUrl>&cookies=<true|false>&block=<true|false>&sid=<sessionId>

- `url` — required. The absolute URL to fetch.
- `rtype` — one of `document | stylesheet | script | image | font | xhr |
  media | other`. Defaults to `other` if omitted/invalid.
- `doc` — the URL of the page requesting this resource. Defaults to
  `url` itself for top-level navigations.
- `cookies` — `"true"` to use this session's cookie jar for this
  request. Anything else (including omitted) means no cookies sent or
  stored.
- `block` — `"false"` to skip the ad/tracker engine for this request;
  anything else (including omitted) means blocking is on. Added in
  Module 3 — this is what the frontend's "Block trackers & ads" setting
  actually controls now.
- `sid` — a per-tab/session identifier the frontend keeps for the
  lifetime of a tab. Cookie jars are keyed by this and live only in
  server process memory.

Response headers: `X-Trackers-Blocked`, `X-Cookies-Stripped`. Status
403 means SSRF-guard/scheme blocked; 502 means the upstream fetch
failed.

## `GET /api/browser/inspect` (Module 3)

    GET /api/browser/inspect?url=<target>

Returns a `SiteInspectionResult` JSON object (shape in
`site-inspector.types.ts`, hand-mirrored on the frontend in
`src/lib/browser-types.ts`): resolved IP addresses, a punycode/homograph
warning flag, a security-header score out of 6, and a TLS certificate
summary. Same SSRF guard as the proxy route applies to the `url` param.
On error, returns `{ error, message }` with a 200 status (the frontend
checks for the `error` key rather than relying on status code here).

## Not part of this module at all

The password-breach checker (`SecurityToolsPanel.tsx`, frontend) calls
`https://api.pwnedpasswords.com` directly from the browser — it never
touches this backend module. See the root `AGENTS.md` for why.

## Dependencies this module adds to the real app's `package.json` (backend side)
- `@ghostery/adblocker` — EasyList/EasyPrivacy-compatible ad/tracker engine
- `cheerio` — HTML rewriting

No new env vars, no API keys required for anything in this module.
