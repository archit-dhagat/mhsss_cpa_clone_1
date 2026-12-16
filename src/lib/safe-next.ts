// Validates a post-sign-in return path (`?next=`). Only same-site relative
// paths are allowed: must start with a single "/", never "//" or "/\",
// no control characters, and must still resolve to this origin.
// Pure: safe in client and edge code.
export function safeNext(v: string | null | undefined): string | null {
  if (!v || typeof v !== "string" || v.length > 512) return null;
  if (!v.startsWith("/") || v.startsWith("//") || v.startsWith("/\\")) return null;
  if (/[\u0000-\u001f\u007f\\]/.test(v)) return null;
  try {
    const base = "http://local.invalid";
    const u = new URL(v, base);
    if (u.origin !== base) return null;
    return u.pathname + u.search + u.hash;
  } catch {
    return null;
  }
}

/** `/login?role=PARENT&next=...` style link with a validated return path. */
export function withNext(href: string, next: string | null | undefined): string {
  const n = safeNext(next);
  if (!n) return href;
  return `${href}${href.includes("?") ? "&" : "?"}next=${encodeURIComponent(n)}`;
}
