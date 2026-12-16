import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { AuthShell } from "@/components/AuthShell";
import { PHOTOS } from "@/components/landing/photos";
import { RegisterForm } from "./RegisterForm";
import { safeNext, withNext } from "@/lib/safe-next";

export const metadata: Metadata = { title: "Create an account" };

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: { next?: string; intent?: string; as?: string };
}) {
  const session = await getSession();
  const intent = searchParams.intent === "adoption" || searchParams.intent === "foster" ? searchParams.intent : null;
  const next = safeNext(searchParams.next) ?? (intent ? `/adoption/apply?type=${intent}` : null);
  if (session) {
    if (next && session.role === "PARENT") redirect(next);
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
          href={withNext(intent || searchParams.as === "PARENT" ? "/login?role=PARENT" : "/login", next)}
          className="inline-flex min-h-[3rem] items-center font-semibold text-brand-700 underline underline-offset-4 hover:no-underline"
        >
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}
