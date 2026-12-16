import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Lock } from "lucide-react";
import { getSession } from "@/lib/session";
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
  // If a role hint is in the URL and it differs from the current session,
  // the user is intentionally switching personas — log out and come back here.
  if (session && searchParams.role && session.role !== searchParams.role) {
    redirect(`/api/auth/logout?to=${encodeURIComponent(withNext(`/login?role=${searchParams.role}`, next))}`);
  }
  if (session) {
    redirect(nextForHome(next, homeFor(session.role)) ?? homeFor(session.role));
  }

  const demoMode = process.env.DEMO_MODE === "true";
  const role = searchParams.role && ROLE_HEADING[searchParams.role] ? searchParams.role : undefined;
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

      <div className="mt-6">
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

function homeFor(role: string): string {
  if (role === "INSPECTOR") return "/inspector";
  if (role === "REGULATOR" || role === "ADMIN") return "/regulator";
  if (role === "PARENT") return "/parent";
  return "/applicant";
}
