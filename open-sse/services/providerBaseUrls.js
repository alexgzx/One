import { getSettings } from "@/lib/localDb";

const TTL_MS = 15_000;
let cache = { ts: 0, map: {} };

export function invalidateProviderBaseUrlCache() {
  cache = { ts: 0, map: {} };
}

/**
 * Per-provider API URL override saved from the provider settings page.
 * Cached briefly so chat requests do not hit the settings table every time.
 */
export async function getProviderBaseUrlOverride(provider) {
  const now = Date.now();
  if (!cache.ts || now - cache.ts > TTL_MS) {
    try {
      const settings = await getSettings();
      cache = { ts: now, map: settings.providerBaseUrls || {} };
    } catch {
      cache = { ts: now, map: cache.map || {} };
    }
  }
  return cache.map?.[provider] || "";
}
