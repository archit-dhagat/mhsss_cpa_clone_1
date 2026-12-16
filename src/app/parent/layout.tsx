import { redirect } from "next/navigation";
import { Home, FileText, Search, HelpCircle } from "lucide-react";
import { getSession } from "@/lib/session";
import { AppShell } from "@/components/AppShell";

export default async function ParentLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.role !== "PARENT" && session.role !== "ADMIN") {
    if (session.role === "APPLICANT") redirect("/applicant");
    if (session.role === "INSPECTOR") redirect("/inspector");
    redirect("/regulator");
  }

  return (
    <AppShell
      session={session}
      brandLine="Family Portal"
      nav={[
        { href: "/parent", label: "Dashboard", icon: <Home className="h-4 w-4" /> },
        { href: "/parent/caps", label: "Family subsidy", icon: <FileText className="h-4 w-4" /> },
        { href: "/search", label: "Find a provider", icon: <Search className="h-4 w-4" /> },
        { href: "/parent/help", label: "Help & resources", icon: <HelpCircle className="h-4 w-4" /> },
      ]}
    >
      {children}
    </AppShell>
  );
}
