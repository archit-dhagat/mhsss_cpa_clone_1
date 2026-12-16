// Redirect targets that never trust client-supplied host headers.
// Pure: safe in route handlers, middleware (edge) and tests.
//
// x-forwarded-host / Host can be set by anyone who reaches the app
// directly, so building an absolute redirect from them lets an attacker
// send users to another site. Instead:
//   - APP_URL set (e.g. https://childcare.example.gov.gy): absolute URL on
//     that origin, so redirects are correct behind any reverse proxy.
//   - APP_URL not set: a relative Location ("/login"), which the browser
//     resolves against the address it is already on.

/** The configured public origin, or null when APP_URL is unset or not an http(s) URL. */
export function configuredOrigin(appUrl: string | undefined = process.env.APP_URL): string | null {
  if (!appUrl) return null;
  try {
    const u = new URL(appUrl);
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    return u.origin;
  } catch {
    return null;
  }
}

/**
 * Location header value for a same-site path (already validated by
 * safeNext or a constant). Absolute on APP_URL when configured, otherwise
 * relative.
 */
export function redirectLocation(path: string, appUrl: string | undefined = process.env.APP_URL): string {
  const p = path.startsWith("/") && !path.startsWith("//") && !path.startsWith("/\\") ? path : "/";
  const origin = configuredOrigin(appUrl);
  return origin ? new URL(p, origin).toString() : p;
}
