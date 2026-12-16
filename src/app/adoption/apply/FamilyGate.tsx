import Link from "next/link";
import { FilePlus, FileText, HeartHandshake, HelpCircle, Home, ListChecks, LogIn, Search, UserPlus } from "lucide-react";
import { getSession } from "@/lib/session";
import { AppShell } from "@/components/AppShell";
import { PublicFooter, PublicHeader } from "@/components/landing/PublicChrome";

/**
 * Shared shell for /adoption/apply and /adoption/track.
 * Signed-in parents / guardians get the family portal shell; anyone else
 * sees a short sign-in prompt (adoption data is never shown publicly).
 */
export async function FamilyGate({ children, intent }: { children: React.ReactNode; intent: "apply" | "track" }) {
  const session = await getSession();

  if (session?.role === "PARENT") {
    return (
      <AppShell
        session={session}
        brandLine="Family Portal"
        nav={[
          { href: "/parent", label: "Dashboard", icon: <Home className="h-4 w-4" /> },
          { href: "/parent/caps", label: "Family subsidy", icon: <FileText className="h-4 w-4" /> },
          { href: "/adoption/apply", label: "Adopt or foster", icon: <FilePlus className="h-4 w-4" /> },
          { href: "/adoption/track", label: "My applications", icon: <ListChecks className="h-4 w-4" /> },
          { href: "/search", label: "Find a provider", icon: <Search className="h-4 w-4" /> },
          { href: "/parent/help", label: "Help & resources", icon: <HelpCircle className="h-4 w-4" /> },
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
          <Link
            href={session ? `/api/auth/logout?to=${encodeURIComponent("/login?role=PARENT")}` : "/login?role=PARENT"}
            className="btn-primary w-full sm:w-auto"
          >
            <LogIn className="h-5 w-5" aria-hidden="true" />
            Sign in
          </Link>
          {!session && (
            <Link href="/register?as=PARENT" className="btn-outline w-full sm:w-auto">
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
