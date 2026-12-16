import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { AuthShell } from "@/components/AuthShell";
import { RegisterForm } from "./RegisterForm";

export const metadata: Metadata = { title: "Create an account" };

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
    <AuthShell
      heading="Create your account."
      lead="Whether you run a day care centre or need help with the cost of childcare, start here."
      points={[
        "Providers: apply for a licence, upload documents and follow each step",
        "Parents: apply for the working-parent childcare subsidy",
        "Everyone: see the status of your application at any time",
      ]}
    >
      <h1 className="text-display-sm">Create an account</h1>
      <p className="mt-2 text-[0.9375rem] text-muted">
        Already have one?{" "}
        <Link href="/login" className="font-medium text-brand-700 underline-offset-4 hover:underline">
          Sign in
        </Link>
      </p>
      <div className="mt-7">
        <RegisterForm />
      </div>
    </AuthShell>
  );
}
