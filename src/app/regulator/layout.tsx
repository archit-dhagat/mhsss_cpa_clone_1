import { redirect } from "next/navigation";
import {
  LayoutDashboard,
  Inbox,
  ClipboardCheck,
  Building2,
  ScrollText,
  Shield as ShieldIcon,
  AlertTriangle,
  HandCoins,
  BarChart3,
  Settings,
  HeartHandshake,
  Send,
  ShieldAlert,
} from "lucide-react";
import { getSession } from "@/lib/session";
import { AppShell } from "@/components/AppShell";

export default async function RegulatorLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.role === "APPLICANT") redirect("/applicant");
  if (session.role === "PARENT") redirect("/parent");
  if (session.role === "INSPECTOR") redirect("/inspector");

  const isAdmin = session.role === "ADMIN";

  return (
    <AppShell
      session={session}
      brandLine="Regulator Console"
      nav={[
        {
          items: [
            { href: "/regulator", label: "Dashboard", icon: <LayoutDashboard className="h-4 w-4" /> },
          ],
        },
        {
          label: "Pipeline",
          items: [
            { href: "/regulator/applications", label: "Applications", icon: <Inbox className="h-4 w-4" /> },
            { href: "/regulator/inspections", label: "Inspections", icon: <ClipboardCheck className="h-4 w-4" /> },
            { href: "/regulator/licenses", label: "Licenses", icon: <ScrollText className="h-4 w-4" /> },
            { href: "/regulator/facilities", label: "Facilities", icon: <Building2 className="h-4 w-4" /> },
          ],
        },
        {
          label: "Children and families",
          items: [
            { href: "/regulator/adoption", label: "Adoption", icon: <HeartHandshake className="h-4 w-4" /> },
            { href: "/regulator/referrals", label: "Referrals", icon: <Send className="h-4 w-4" /> },
            { href: "/regulator/protection", label: "Child protection", icon: <ShieldAlert className="h-4 w-4" /> },
          ],
        },
        {
          label: "Operations",
          items: [
            { href: "/regulator/background-checks", label: "Background checks", icon: <ShieldIcon className="h-4 w-4" /> },
            { href: "/regulator/enforcement", label: "Enforcement", icon: <AlertTriangle className="h-4 w-4" /> },
            { href: "/regulator/caps", label: "Family subsidy (CFS)", icon: <HandCoins className="h-4 w-4" /> },
            { href: "/regulator/reports", label: "Reports", icon: <BarChart3 className="h-4 w-4" /> },
          ],
        },
        ...(isAdmin
          ? [
              {
                label: "Configuration",
                items: [
                  { href: "/admin", label: "State configuration", icon: <Settings className="h-4 w-4" /> },
                ],
              },
            ]
          : []),
      ]}
    >
      {children}
    </AppShell>
  );
}
