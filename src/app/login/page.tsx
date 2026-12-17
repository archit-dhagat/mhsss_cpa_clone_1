import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Lock, LogOut } from "lucide-react";
import { getSession } from "@/lib/session";
import { homeFor, ROLE_LABEL_GY } from "@/lib/roles";
import { EIdSignIn } from "@/components/auth/EIdSignIn";
import { nextForHome, safeNext, withNext } from "@/lib/safe-next";
import { AuthShell } from "@/components/AuthShell";
import { PHOTOS } from "@/components/landing/photos";
import { InfoTip } from "@/components/ui/InfoTip";
import { DemoPersonaPicker, type DemoPersona } from "./DemoPersonaPicker";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Sign in" };

/**
 * Seeded demo accounts. Defined in this server file and handed to the client
 * only when DEMO_MODE is on, so nothing here ships in the bundle otherwise.
 */
const DEMO_PASSWORD = "demo1234";
const DEMO_PERSONAS: DemoPersona[] = [
  { role: "APPLICANT", title: "Provider", email: "applicant@demo.gov" },
  { role: "REGULATOR", title: "CPA officer", email: "regulator@demo.gov" },
  { role: "INSPECTOR", title: "Inspector", email: "inspector@demo.gov" },
  { role: "PARENT", title: "Parent", email: "parent@demo.gov" },
  { role: "ADMIN", title: "Administrator", email: "admin@demo.gov" },
];

const ROLE_HEADING: Record<string, string> = {
  APPLICANT: "Provider sign in",
  PARENT: "Parent sign in",
  REGULATOR: "Staff sign in",
  INSPECTOR: "Staff sign in",
  ADMIN: "Staff sign in",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: { role?: string; error?: string; next?: string };
}) {
  const session = await getSession();
  const next = safeNext(searchParams.next);
  const role = searchParams.role && ROLE_HEADING[searchParams.role] ? searchParams.role : undefined;
  // Signed in, but the link asks for a different kind of account: offer to
  // sign out first. Sign-out is a POST (never a redirect to a GET), so no
  // other site can sign the user out.
  if (session && role && session.role !== role) {
    const back = withNext(`/login?role=${role}`, next);
    return (
      <AuthShell photo={PHOTOS.seatedTogether} heading="Safe, licensed childcare in every region.">
        <h1 className="text-display-sm">You are already signed in</h1>
        <p className="mt-3 text-lg text-ink-700">
          You are signed in as: {ROLE_LABEL_GY[session.role]}. Sign out to use a different account.
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <form action={`/api/auth/logout?to=${encodeURIComponent(back)}`} method="post">
            <button type="submit" className="btn-primary w-full sm:w-auto">
              <LogOut className="h-5 w-5" aria-hidden="true" />
              Sign out and continue
            </button>
          </form>
          <Link href={homeFor(session.role)} className="btn-outline w-full sm:w-auto">
            Go to my dashboard
          </Link>
        </div>
      </AuthShell>
    );
  }
  if (session) {
    redirect(nextForHome(next, homeFor(session.role)) ?? homeFor(session.role));
  }

  const demoMode = process.env.DEMO_MODE === "true";
  const staff = role === "REGULATOR" || role === "INSPECTOR" || role === "ADMIN";

  return (
    <AuthShell photo={PHOTOS.seatedTogether} heading="Safe, licensed childcare in every region.">
      <p className="inline-flex items-center gap-2 text-[0.9375rem] font-semibold text-brand-700">
        <Lock className="h-4 w-4" aria-hidden="true" />
        Secure sign-in
        <InfoTip label="About secure sign-in">
          Your details are used only for your application. Sign out when you finish on a shared phone or computer.
        </InfoTip>
      </p>
      <h1 className="mt-1 text-display-sm">{role ? ROLE_HEADING[role] : "Sign in"}</h1>

      <EIdSignIn />

      <div className="mt-5">
        <LoginForm error={searchParams.error} next={next} />
        <p className="mt-3 text-sm text-muted">Your details are kept private.</p>
      </div>

      {!staff && (
        <p className="mt-4 text-base text-ink-700">
          New here?{" "}
          <Link
            href={withNext(role === "PARENT" ? "/register?as=PARENT" : role === "APPLICANT" ? "/register?as=APPLICANT" : "/register", next)}
            className="inline-flex min-h-[3rem] items-center font-semibold text-brand-700 underline underline-offset-4 hover:no-underline"
          >
            Create an account
          </Link>
        </p>
      )}

      {demoMode && <DemoPersonaPicker personas={DEMO_PERSONAS} password={DEMO_PASSWORD} highlight={role} next={next} />}
    </AuthShell>
  );
}
