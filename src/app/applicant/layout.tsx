import { redirect } from "next/navigation";
import { loginWithNext } from "@/lib/login-redirect";
import { getSession } from "@/lib/session";
import { AppShell } from "@/components/AppShell";
import { PROVIDER_NAV } from "./nav";

export default async function ApplicantLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect(loginWithNext());
  if (session.role !== "APPLICANT" && session.role !== "ADMIN") {
    redirect("/regulator");
  }
  return (
    <AppShell session={session} brandLine="Provider Portal" nav={PROVIDER_NAV}>
      {children}
    </AppShell>
  );
}
