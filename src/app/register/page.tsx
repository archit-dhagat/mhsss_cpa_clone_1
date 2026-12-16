import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { AuthShell } from "@/components/AuthShell";
import { PHOTOS } from "@/components/landing/photos";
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
    <AuthShell photo={PHOTOS.seatedTogether} heading="Safe, licensed childcare in every region.">
      <h1 className="text-display-sm">Create an account</h1>
      <div className="mt-6">
        <RegisterForm />
      </div>
      <p className="mt-4 text-base text-ink-700">
        Have an account?{" "}
        <Link
          href="/login"
          className="inline-flex min-h-[3rem] items-center font-semibold text-brand-700 underline underline-offset-4 hover:no-underline"
        >
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}
