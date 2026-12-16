import Link from "next/link";
import { redirect } from "next/navigation";
import { Shield } from "lucide-react";
import { getSession } from "@/lib/session";
import { LoginForm } from "./LoginForm";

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

  return (
    <div className="min-h-screen flex">
      <div className="hidden lg:flex w-1/2 bg-navy-900 text-white flex-col justify-between p-12">
        <Link href="/" className="flex items-center gap-2 text-white">
          <Shield className="h-7 w-7 text-accent-500" />
          <span className="text-xl font-bold">Aegis</span>
        </Link>
        <div>
          <h2 className="text-3xl font-bold leading-tight mb-3">
            One platform for every stakeholder in child care.
          </h2>
          <p className="text-navy-200 leading-relaxed max-w-md">
            Apply for a license, review submissions, run inspections, issue subsidies — all in one
            place, with audit trails and federal reporting built in.
          </p>
        </div>
        <div className="text-xs text-navy-300">Aegis Child Care Platform</div>
      </div>

      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 bg-slate-50">
        <div className="w-full max-w-md">
          <h1 className="text-2xl font-bold mb-2">Sign in</h1>
          <p className="text-sm text-slate-600 mb-6">Welcome back.</p>

          <LoginForm error={searchParams.error} />

          <div className="mt-6 text-sm text-center text-slate-600">
            Don&apos;t have an account?{" "}
            <Link href="/register" className="text-navy-900 font-semibold hover:underline">
              Create one
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

function homeFor(role: string): string {
  if (role === "INSPECTOR") return "/inspector";
  if (role === "REGULATOR" || role === "ADMIN") return "/regulator";
  if (role === "PARENT") return "/parent";
  return "/applicant";
}
