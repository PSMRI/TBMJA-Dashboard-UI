/**
 * Path prefixes of the backend services the browser reaches through this app instead of directly.
 * The sign-in cookie is `SameSite=Strict` and tied to one host, so a page on another origin can neither
 * store nor send it; routing the calls through the page's own origin makes the cookie first-party
 * (and removes the need for CORS). Adding a backend service is one more entry here.
 */
export const PROXIED_PREFIXES = ["/common-api", "/tbmja-api"] as const;

export interface Rewrite { source: string; destination: string }

/** Rewrites for the prefixes above. No target means no proxy, so direct-to-backend setups are untouched. */
export function backendRewrites(target: string | undefined): Rewrite[] {
  const origin = (target ?? "").trim().replace(/\/+$/, "");
  if (!origin) return [];
  if (!/^https?:\/\/[^/\s]+$/.test(origin)) {
    throw new Error("BACKEND_PROXY_TARGET must be an origin such as https://host, with no path.");
  }
  return PROXIED_PREFIXES.map((prefix) => ({ source: `${prefix}/:path*`, destination: `${origin}${prefix}/:path*` }));
}
