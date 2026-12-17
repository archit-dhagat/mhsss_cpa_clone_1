import { redirect } from "next/navigation";
import { Home, HandCoins, HeartHandshake, Search, HelpCircle } from "lucide-react";
import { loginWithNext } from "@/lib/login-redirect";
import { getSession } from "@/lib/session";
import { AppShell } from "@/components/AppShell";

export default async function ParentLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect(loginWithNext());
  if (session.role !== "PARENT" && session.role !== "ADMIN") {
    if (session.role === "APPLICANT") redirect("/applicant");
    if (session.role === "INSPECTOR") redirect("/inspector");
    redirect("/regulator");
  }

  return (
    <AppShell
      session={session}
      brandLine="Parent portal"
      nav={[
        { href: "/parent", label: "Home", icon: <Home className="h-4 w-4" /> },
        { href: "/parent/subsidy", label: "Subsidy", icon: <HandCoins className="h-4 w-4" /> },
        { href: "/adoption/track", label: "Adoption and foster care", icon: <HeartHandshake className="h-4 w-4" /> },
        { href: "/search", label: "Find a centre", icon: <Search className="h-4 w-4" /> },
        { href: "/parent/help", label: "Help", icon: <HelpCircle className="h-4 w-4" /> },
      ]}
    >
      {children}
    </AppShell>
  );
}
