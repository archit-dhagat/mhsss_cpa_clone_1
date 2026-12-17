import Link from "next/link";
import { FilePlus, HandCoins, HeartHandshake, HelpCircle, Home, LogIn, Search, UserPlus } from "lucide-react";
import { getSession } from "@/lib/session";
import { withNext } from "@/lib/safe-next";
import { AppShell } from "@/components/AppShell";
import { PublicFooter, PublicHeader } from "@/components/landing/PublicChrome";

/**
 * Shared shell for /adoption/apply and /adoption/track.
 * Signed-in parents / guardians get the family portal shell; anyone else
 * sees a short sign-in prompt (adoption data is never shown publicly).
 */
export async function FamilyGate({ children, intent }: { children: React.ReactNode; intent: "apply" | "track" }) {
  const session = await getSession();
  // Signed-out visitors are sent to /login?next=… by src/middleware.ts; this
  // prompt covers an expired session or a signed-in non-parent account.
  const loginHref = withNext("/login?role=PARENT", `/adoption/${intent}`);

  if (session?.role === "PARENT") {
    return (
      <AppShell
        session={session}
        brandLine="Parent portal"
        nav={[
          { href: "/parent", label: "Home", icon: <Home className="h-4 w-4" /> },
          { href: "/parent/subsidy", label: "Subsidy", icon: <HandCoins className="h-4 w-4" /> },
          { href: "/adoption/track", label: "Adoption and foster care", icon: <HeartHandshake className="h-4 w-4" /> },
          { href: "/adoption/apply", label: "Apply to adopt or foster", icon: <FilePlus className="h-4 w-4" /> },
          { href: "/search", label: "Find a centre", icon: <Search className="h-4 w-4" /> },
          { href: "/parent/help", label: "Help", icon: <HelpCircle className="h-4 w-4" /> },
        ]}
      >
        {children}
      </AppShell>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <PublicHeader />
      <main id="main-content" className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center px-4 py-12 text-center">
        <span aria-hidden="true" className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-50 text-brand-700">
          <HeartHandshake className="h-7 w-7" />
        </span>
        <h1 className="mt-5 text-display-sm">
          {intent === "apply" ? "Sign in to apply" : "Sign in to track your application"}
        </h1>
        {session ? (
          <p className="mt-3 text-lg text-muted">Use a family account.</p>
        ) : null}
        <div className="mt-8 flex w-full flex-col gap-3 sm:flex-row sm:justify-center">
          {session ? (
            // Signed in with a non-family account: sign out (POST) first.
            <form action={`/api/auth/logout?to=${encodeURIComponent(loginHref)}`} method="post">
              <button type="submit" className="btn-primary w-full sm:w-auto">
                <LogIn className="h-5 w-5" aria-hidden="true" />
                Sign in
              </button>
            </form>
          ) : (
            <Link href={loginHref} className="btn-primary w-full sm:w-auto">
              <LogIn className="h-5 w-5" aria-hidden="true" />
              Sign in
            </Link>
          )}
          {!session && (
            <Link href={withNext("/register?as=PARENT", `/adoption/${intent}`)} className="btn-outline w-full sm:w-auto">
              <UserPlus className="h-5 w-5" aria-hidden="true" />
              Create account
            </Link>
          )}
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
