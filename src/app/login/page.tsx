import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { AuthShell } from "@/components/AuthShell";
import { DemoPersonaPicker, type DemoPersona } from "./DemoPersonaPicker";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Sign in" };

/**
 * Seeded demo accounts. Defined in this server file and handed to the client
 * only when DEMO_MODE is on, so nothing here ships in the bundle otherwise.
 */
const DEMO_PASSWORD = "demo1234";
const DEMO_PERSONAS: DemoPersona[] = [
  { role: "APPLICANT", title: "Provider", description: "A day care centre applying for its licence", email: "applicant@demo.gov" },
  { role: "REGULATOR", title: "CPA officer", description: "Reviews applications and issues licences", email: "regulator@demo.gov" },
  { role: "INSPECTOR", title: "Inspector", description: "Visits centres and records findings", email: "inspector@demo.gov" },
  { role: "PARENT", title: "Parent", description: "Applies for the childcare subsidy", email: "parent@demo.gov" },
  { role: "ADMIN", title: "Administrator", description: "Fees, rules and audit settings", email: "admin@demo.gov" },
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
  searchParams: { role?: string; error?: string };
}) {
  const session = await getSession();
  // If a role hint is in the URL and it differs from the current session,
  // the user is intentionally switching personas — log out and come back here.
  if (session && searchParams.role && session.role !== searchParams.role) {
    redirect(`/api/auth/logout?to=${encodeURIComponent(`/login?role=${searchParams.role}`)}`);
  }
  if (session) {
    redirect(homeFor(session.role));
  }

  const demoMode = process.env.DEMO_MODE === "true";
  const role = searchParams.role && ROLE_HEADING[searchParams.role] ? searchParams.role : undefined;
  const staff = role === "REGULATOR" || role === "INSPECTOR" || role === "ADMIN";

  return (
    <AuthShell
      heading="One place for childcare licensing in Guyana."
      lead="Providers, parents and CPA staff use the same record, so everyone sees where an application stands."
      points={[
        "Apply for a licence and follow it to a decision",
        "Apply for the working-parent childcare subsidy",
        "Check that any centre is licensed",
      ]}
    >
      <h1 className="text-display-sm">{role ? ROLE_HEADING[role] : "Sign in"}</h1>
      <p className="mt-2 text-[0.9375rem] text-muted">
        {staff ? "Use your CPA staff account." : "Enter the email and password for your account."}
      </p>

      <div className="mt-7">
        <LoginForm error={searchParams.error} />
      </div>

      {!staff && (
        <p className="mt-6 text-sm text-muted">
          New here?{" "}
          <Link
            href={role === "PARENT" ? "/register?as=PARENT" : role === "APPLICANT" ? "/register?as=APPLICANT" : "/register"}
            className="font-medium text-brand-700 underline-offset-4 hover:underline"
          >
            Create an account
          </Link>
        </p>
      )}

      {demoMode && <DemoPersonaPicker personas={DEMO_PERSONAS} password={DEMO_PASSWORD} highlight={role} />}
    </AuthShell>
  );
}

function homeFor(role: string): string {
  if (role === "INSPECTOR") return "/inspector";
  if (role === "REGULATOR" || role === "ADMIN") return "/regulator";
  if (role === "PARENT") return "/parent";
  return "/applicant";
}
