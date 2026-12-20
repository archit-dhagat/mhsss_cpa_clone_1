import { redirect } from "next/navigation";
import { loginWithNext } from "@/lib/login-redirect";
import { getSession } from "@/lib/session";
import { LayoutDashboard, Banknote, Users, BookOpen, MapPinned, ScrollText, ShieldCheck, SlidersHorizontal, GraduationCap } from "lucide-react";
import { AppShell } from "@/components/AppShell";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect(loginWithNext());
  if (session.role !== "ADMIN") redirect("/regulator");

  return (
    <AppShell
      session={session}
      brandLine="MHSSS Administration"
      region="All regions"
      nav={[
        { href: "/admin", label: "Overview", icon: <LayoutDashboard className="h-4 w-4" /> },
        { href: "/admin/users", label: "Users", icon: <Users className="h-4 w-4" /> },
        { href: "/admin/training", label: "Training", icon: <GraduationCap className="h-4 w-4" /> },
        { href: "/admin/fees", label: "Licence fees", icon: <Banknote className="h-4 w-4" /> },
        { href: "/admin/ratios", label: "Licensing rules", icon: <SlidersHorizontal className="h-4 w-4" /> },
        { href: "/admin/rules", label: "Minimum Standards", icon: <BookOpen className="h-4 w-4" /> },
        { href: "/admin/regions", label: "Regions", icon: <MapPinned className="h-4 w-4" /> },
        { href: "/admin/compliance", label: "Security and audit", icon: <ShieldCheck className="h-4 w-4" /> },
        { href: "/regulator", label: "Licensing console", icon: <ScrollText className="h-4 w-4" /> },
      ]}
    >
      {children}
    </AppShell>
  );
}
