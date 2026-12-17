// CSRF check for state-changing requests that do not need a cookie to do
// harm (sign-out clears the cookie whether or not one is sent, so
// SameSite alone does not protect it). Pure: safe in route handlers and tests.
//
// A browser always sends Origin on a cross-site POST and, in current
// browsers, Sec-Fetch-Site. Non-browser clients (curl, the smoke test)
// send neither and are allowed: they cannot ride a victim's session.

export interface OriginHeaders {
  origin: string | null;
  secFetchSite: string | null;
  /** The Host header the browser sent (the site the user is on). */
  host: string | null;
  /** x-forwarded-host from a reverse proxy, if any. */
  forwardedHost?: string | null;
}

export function isCrossSiteRequest(h: OriginHeaders, appUrl: string | undefined = process.env.APP_URL): boolean {
  if (h.secFetchSite === "cross-site" || h.secFetchSite === "same-site") return true;
  if (!h.origin) return false;
  if (h.origin === "null") return true; // sandboxed or opaque origin
  let originHost: string;
  try {
    originHost = new URL(h.origin).host;
  } catch {
    return true;
  }
  const allowed = new Set<string>();
  if (appUrl) {
    try {
      allowed.add(new URL(appUrl).host);
    } catch {
      /* ignore a malformed APP_URL */
    }
  }
  // In a CSRF attack the victim's browser sets Host (and the proxy sets
  // x-forwarded-host) to this site; a cross-site form or fetch cannot set
  // either header, so neither can be made to match the attacker's Origin.
  if (h.host) allowed.add(h.host);
  if (h.forwardedHost) allowed.add(h.forwardedHost.split(",")[0].trim());
  return !allowed.has(originHost);
}
