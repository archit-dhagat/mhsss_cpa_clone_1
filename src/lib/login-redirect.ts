import { headers } from "next/headers";
import { withNext } from "@/lib/safe-next";

/**
 * Sign-in URL for a signed-out visitor to a server layout or page, keeping
 * the requested path as `?next=`. Layouts do not get the pathname, so it
 * comes from the x-pathname header set by src/middleware.ts, validated by
 * safeNext (same-origin relative paths only). Server-only.
 */
export function loginWithNext(): string {
  return withNext("/login", headers().get("x-pathname"));
}
