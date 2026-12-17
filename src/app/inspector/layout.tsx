import { redirect } from "next/navigation";
import { ClipboardCheck, CalendarDays, History, HelpCircle } from "lucide-react";
import { loginWithNext } from "@/lib/login-redirect";
import { getSession } from "@/lib/session";
import { AppShell } from "@/components/AppShell";
import { findRegion } from "@/lib/guyana";

export default async function InspectorLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect(loginWithNext());
  if (session.role !== "INSPECTOR" && session.role !== "ADMIN") {
    if (session.role === "APPLICANT") redirect("/applicant");
    if (session.role === "PARENT") redirect("/parent");
    redirect("/regulator");
  }

  const region =
    session.role === "ADMIN"
      ? "All regions"
      : session.regionIds
          .map((id) => findRegion(id))
          .filter(Boolean)
          .map((r) => `Region ${r!.number}`)
          .join(", ");

  return (
    <AppShell
      session={session}
      brandLine="CPA Assessments"
      region={region || undefined}
      nav={[
        { href: "/inspector", label: "My assessments", icon: <ClipboardCheck className="h-4 w-4" /> },
        { href: "/inspector/schedule", label: "Schedule", icon: <CalendarDays className="h-4 w-4" /> },
        { href: "/inspector/history", label: "Completed", icon: <History className="h-4 w-4" /> },
        { href: "/inspector/help", label: "Help", icon: <HelpCircle className="h-4 w-4" /> },
      ]}
    >
      {children}
    </AppShell>
  );
}
