const TRACKING_PARAM_PATTERNS: RegExp[] = [
  /^utm_/i,
  /^fbclid$/i,
  /^gclid$/i,
  /^gclsrc$/i,
  /^dclid$/i,
  /^msclkid$/i,
  /^mc_(eid|cid)$/i,
  /^igshid$/i,
  /^yclid$/i,
  /^_ga$/i,
  /^_gl$/i,
  /^ref_src$/i,
  /^ref_url$/i,
  /^spm$/i,
  /^vero_(id|conv)$/i,
  /^mkt_tok$/i,
  /^trk$/i,
  /^trkCampaign$/i,
  /^oly_(anon|enc)_id$/i,
  /^si$/i,
];

function isTrackingParam(key: string): boolean {
  return TRACKING_PARAM_PATTERNS.some((pattern) => pattern.test(key));
}

export function stripTrackingParams(rawUrl: string): string {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return rawUrl;
  }

  const toDelete: string[] = [];
  url.searchParams.forEach((_value, key) => {
    if (isTrackingParam(key)) toDelete.push(key);
  });
  toDelete.forEach((key) => url.searchParams.delete(key));

  return url.toString();
}
