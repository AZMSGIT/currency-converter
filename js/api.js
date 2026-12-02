/* api.js — everything about exchange rates. No DOM code here. */
const API_URL = "https://open.er-api.com/v6/latest/USD";
const CACHE_KEY = "cc_rates_cache";
const CACHE_TTL_MS = 60 * 60 * 1000; // reuse rates for 1 hour to avoid extra requests

/** Read cached rates from localStorage (or null). */
function readCache() {
  try {
    const c = JSON.parse(localStorage.getItem(CACHE_KEY));
    return c && c.rates && c.savedAt ? c : null;
  } catch { return null; }
}

/**
 * Get rates relative to USD.
 * Returns { rates, updated (Date from the API), fromCache, stale }.
 * force=true skips the cache. If the network fails but old data exists,
 * the old data is returned with stale=true; otherwise the error is thrown.
 */
async function getRates(force = false) {
  const cached = readCache();
  if (!force && cached && Date.now() - cached.savedAt < CACHE_TTL_MS) {
    return { rates: cached.rates, updated: new Date(cached.updatedMs), fromCache: true, stale: false };
  }
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 10000); // give up after 10 s
    const res = await fetch(API_URL, { signal: ctrl.signal });
    clearTimeout(timer);
    if (!res.ok) throw new Error("Server answered with status " + res.status);
    const data = await res.json();
    if (data.result !== "success" || !data.rates) throw new Error("The API returned an unexpected answer");
    const updatedMs = data.time_last_update_unix * 1000;
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({ rates: data.rates, updatedMs, savedAt: Date.now() }));
    } catch { /* storage full or blocked: not critical */ }
    return { rates: data.rates, updated: new Date(updatedMs), fromCache: false, stale: false };
  } catch (err) {
    if (cached) return { rates: cached.rates, updated: new Date(cached.updatedMs), fromCache: true, stale: true };
    throw err;
  }
}

/**
 * Convert via USD: amount / rate(from) * rate(to).
 * Returns null if a rate is missing or invalid, so no wrong number is ever shown.
 */
function convert(amount, from, to, rates) {
  const a = rates && rates[from], b = rates && rates[to];
  if (!Number.isFinite(amount) || !(a > 0) || !(b > 0)) return null;
  return (amount / a) * b;
}

/** Rate for exactly 1 unit of `from` expressed in `to`. */
function pairRate(from, to, rates) {
  return convert(1, from, to, rates);
}

if (typeof module !== "undefined") module.exports = { convert, pairRate };
