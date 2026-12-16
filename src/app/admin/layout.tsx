import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { LayoutDashboard, DollarSign, Users, BookOpen, Building, ScrollText, ShieldCheck } from "lucide-react";
import { AppShell } from "@/components/AppShell";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.role !== "ADMIN") redirect("/regulator");

  return (
    <AppShell
      session={session}
      brandLine="State Configuration"
      nav={[
        { href: "/admin", label: "Console", icon: <LayoutDashboard className="h-4 w-4" /> },
        { href: "/admin/fees", label: "Fee schedule", icon: <DollarSign className="h-4 w-4" /> },
        { href: "/admin/ratios", label: "Ratio table", icon: <Users className="h-4 w-4" /> },
        { href: "/admin/rules", label: "Indicator library", icon: <BookOpen className="h-4 w-4" /> },
        { href: "/admin/tenants", label: "Tenants", icon: <Building className="h-4 w-4" /> },
        { href: "/admin/compliance", label: "Compliance & Security", icon: <ShieldCheck className="h-4 w-4" /> },
        { href: "/regulator", label: "← Back to console", icon: <ScrollText className="h-4 w-4" /> },
      ]}
    >
      {children}
    </AppShell>
  );
}
