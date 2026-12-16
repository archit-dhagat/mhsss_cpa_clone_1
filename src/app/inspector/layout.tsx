import { redirect } from "next/navigation";
import { ClipboardCheck, CalendarDays, History, HelpCircle } from "lucide-react";
import { getSession } from "@/lib/session";
import { AppShell } from "@/components/AppShell";

export default async function InspectorLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.role !== "INSPECTOR" && session.role !== "ADMIN") {
    if (session.role === "APPLICANT") redirect("/applicant");
    if (session.role === "PARENT") redirect("/parent");
    redirect("/regulator");
  }

  return (
    <AppShell
      session={session}
      brandLine="Inspector Portal"
      nav={[
        { href: "/inspector", label: "My queue", icon: <ClipboardCheck className="h-4 w-4" /> },
        { href: "/inspector/schedule", label: "Schedule", icon: <CalendarDays className="h-4 w-4" /> },
        { href: "/inspector/history", label: "History", icon: <History className="h-4 w-4" /> },
        { href: "/help", label: "Help & resources", icon: <HelpCircle className="h-4 w-4" /> },
      ]}
    >
      {children}
    </AppShell>
  );
}
