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
  FileSearch,
  GraduationCap,
} from "lucide-react";
import { loginWithNext } from "@/lib/login-redirect";
import { getSession } from "@/lib/session";
import { AppShell } from "@/components/AppShell";
import { regionLabel } from "@/lib/guyana";

export default async function RegulatorLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect(loginWithNext());
  if (session.role === "APPLICANT") redirect("/applicant");
  if (session.role === "PARENT") redirect("/parent");
  if (session.role === "INSPECTOR") redirect("/inspector");

  const isAdmin = session.role === "ADMIN";
  const region =
    isAdmin ? "All regions" : session.regionIds.length === 1 ? regionLabel(session.regionIds[0]) : `${session.regionIds.length} regions`;

  return (
    <AppShell
      session={session}
      brandLine="CPA Licensing"
      region={region}
      nav={[
        {
          items: [
            { href: "/regulator", label: "Dashboard", icon: <LayoutDashboard className="h-4 w-4" /> },
            { href: "/regulator/cases", label: "Case search", icon: <FileSearch className="h-4 w-4" /> },
          ],
        },
        {
          label: "Licensing",
          items: [
            { href: "/regulator/applications", label: "Applications", icon: <Inbox className="h-4 w-4" /> },
            { href: "/regulator/inspections", label: "Assessments", icon: <ClipboardCheck className="h-4 w-4" /> },
            { href: "/regulator/licenses", label: "Licences", icon: <ScrollText className="h-4 w-4" /> },
            { href: "/regulator/facilities", label: "Centres", icon: <Building2 className="h-4 w-4" /> },
            { href: "/regulator/training", label: "Workforce training", icon: <GraduationCap className="h-4 w-4" /> },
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
            { href: "/regulator/background-checks", label: "Police clearances", icon: <ShieldIcon className="h-4 w-4" /> },
            { href: "/regulator/enforcement", label: "Compliance", icon: <AlertTriangle className="h-4 w-4" /> },
            { href: "/regulator/subsidy", label: "Childcare subsidy", icon: <HandCoins className="h-4 w-4" /> },
            { href: "/regulator/reports", label: "Reports", icon: <BarChart3 className="h-4 w-4" /> },
          ],
        },
        ...(isAdmin
          ? [
              {
                label: "Administration",
                items: [{ href: "/admin", label: "Settings", icon: <Settings className="h-4 w-4" /> }],
              },
            ]
          : []),
      ]}
    >
      {children}
    </AppShell>
  );
}
