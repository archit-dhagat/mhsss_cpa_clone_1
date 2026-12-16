import Link from "next/link";
import { redirect } from "next/navigation";
import { Shield } from "lucide-react";
import { getSession } from "@/lib/session";
import { RegisterForm } from "./RegisterForm";

export default async function RegisterPage() {
  const session = await getSession();
  if (session) {
    redirect(
      session.role === "PARENT"
        ? "/parent"
        : session.role === "INSPECTOR"
        ? "/inspector"
        : session.role === "REGULATOR" || session.role === "ADMIN"
        ? "/regulator"
        : "/applicant"
    );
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
            Welcome to Aegis.
          </h2>
          <p className="text-navy-200 leading-relaxed max-w-md">
            Whether you&apos;re opening a child care program or looking for subsidized care for
            your family, the right portal is one click away.
          </p>
          <ul className="mt-6 space-y-2 text-sm text-navy-100">
            <li>✓ Providers: multi-step license application with document checklist</li>
            <li>✓ Families: subsidy eligibility wizard + provider finder</li>
            <li>✓ Real-time status timeline for every case</li>
            <li>✓ Secure, audit-logged, NIEER-aligned</li>
          </ul>
        </div>
      </div>

      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 bg-slate-50">
        <div className="w-full max-w-md">
          <h1 className="text-2xl font-bold mb-2">Create an account</h1>
          <p className="text-sm text-slate-600 mb-6">
            Already have an account?{" "}
            <Link href="/login" className="text-navy-900 font-semibold hover:underline">
              Sign in
            </Link>
          </p>
          <RegisterForm />
        </div>
      </div>
    </div>
  );
}
