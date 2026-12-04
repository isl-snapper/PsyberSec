import { FiltersEngine, Request } from '@ghostery/adblocker';
import type { ProxyResourceType } from './browser.types';

// Minimal offline fallback — used only if fetching the live EasyList/
// EasyPrivacy prebuilt lists fails (no outbound network access, etc.).
// Swap FiltersEngine.fromPrebuiltAdsAndTracking's remote fetch back on
// once the deployment environment allows it; this keeps the module
// testable and useful even without that access.
const FALLBACK_FILTER_LIST = `
||doubleclick.net^
||googlesyndication.com^
||googletagmanager.com^
||google-analytics.com^
||googletagservices.com^
||adservice.google.com^
||facebook.net^
||connect.facebook.net^
||ads-twitter.com^
||analytics.twitter.com^
||scorecardresearch.com^
||quantserve.com^
||criteo.com^
||criteo.net^
||taboola.com^
||outbrain.com^
||adnxs.com^
||rubiconproject.com^
||pubmatic.com^
||hotjar.com^
||segment.io^
||mixpanel.com^
||amplitude.com^
||mouseflow.com^
||crazyegg.com^
||bat.bing.com^
||clarity.ms^
||nr-data.net^
`;

const RESOURCE_TYPE_MAP: Record<ProxyResourceType, string> = {
  document: 'document',
  stylesheet: 'stylesheet',
  script: 'script',
  image: 'image',
  font: 'font',
  xhr: 'xmlhttprequest',
  media: 'media',
  other: 'other',
};

let enginePromise: Promise<FiltersEngine> | null = null;

async function loadEngine(): Promise<FiltersEngine> {
  try {
    const remote = await Promise.race([
      FiltersEngine.fromPrebuiltAdsAndTracking(fetch),
      new Promise<never>((_resolve, reject) =>
        setTimeout(() => reject(new Error('timed out fetching prebuilt lists')), 8000),
      ),
    ]);
    console.log('[browser] adblock engine loaded from live EasyList/EasyPrivacy lists');
    return remote;
  } catch (err) {
    console.warn(
      '[browser] falling back to the built-in offline filter list:',
      err instanceof Error ? err.message : err,
    );
    return FiltersEngine.parse(FALLBACK_FILTER_LIST);
  }
}

export function getAdblockEngine(): Promise<FiltersEngine> {
  if (!enginePromise) {
    enginePromise = loadEngine();
  }
  return enginePromise;
}

export async function isTrackerOrAd(
  targetUrl: string,
  sourceUrl: string,
  resourceType: ProxyResourceType,
): Promise<boolean> {
  const engine = await getAdblockEngine();
  const rawDetails = {
    url: targetUrl,
    sourceUrl,
    type: RESOURCE_TYPE_MAP[resourceType],
  };
  // Cast through unknown: the exact literal union for `type` isn't
  // conveniently re-exported, so this keeps the rest of the module
  // strictly typed without hand-copying that union here.
  const request = Request.fromRawDetails(
    rawDetails as unknown as Parameters<typeof Request.fromRawDetails>[0],
  );
  const { match } = engine.match(request);
  return match;
}
