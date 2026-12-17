import { redirect } from "next/navigation";
import { loginWithNext } from "@/lib/login-redirect";
import { getSession, type SessionPayload } from "@/lib/session";

/**
 * Session for a staff page. Layout and page render in parallel, so a page
 * cannot rely on the layout's redirect: send signed-out visitors to /login
 * here instead of crashing on a null session.
 */
export async function pageSession(): Promise<SessionPayload> {
  const s = await getSession();
  if (!s) redirect(loginWithNext());
  return s;
}
