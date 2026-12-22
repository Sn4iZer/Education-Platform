export const attributionKeys = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
  "gclid",
  "fbclid",
  "ttclid",
  "referrer",
  "landing_path",
] as const;

export type Attribution = Partial<
  Record<(typeof attributionKeys)[number], string>
>;

const STORAGE_KEY = "attribution";
const MAX_LENGTH = 200;

let current: Attribution | null = null;

export function readAttribution(url: URL, referrer: string): Attribution {
  const result: Attribution = {};
  for (const key of attributionKeys) {
    const value = url.searchParams.get(key)?.trim();
    if (value) result[key] = value.slice(0, MAX_LENGTH);
  }
  delete result.referrer;
  if (URL.canParse(referrer)) {
    const { host } = new URL(referrer);
    if (host !== url.host) result.referrer = host.slice(0, MAX_LENGTH);
  }
  result.landing_path = url.pathname.slice(0, MAX_LENGTH);
  return result;
}

/**
 * Returns how the visitor first arrived. Kept in memory until they accept
 * analytics, so nothing is stored on their device without consent.
 */
export function getAttribution(): Attribution {
  if (current) return current;
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) current = JSON.parse(stored) as Attribution;
  } catch {
    // Storage can be blocked or corrupted; fall back to the current page.
  }
  current ??= readAttribution(new URL(location.href), document.referrer);
  return current;
}

export function storeAttribution() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(getAttribution()));
  } catch {
    // Without storage, attribution lasts until the page is closed.
  }
}

export function clearStoredAttribution() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Nothing was stored.
  }
}
