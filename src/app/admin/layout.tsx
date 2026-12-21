import { redirect } from "next/navigation";
import { loginWithNext } from "@/lib/login-redirect";
import { getSession } from "@/lib/session";
import {
  AlertTriangle,
  Banknote,
  BookOpen,
  Briefcase,
  ClipboardList,
  Database,
  FileText,
  GraduationCap,
  LayoutDashboard,
  ListChecks,
  MapPinned,
  Plug,
  ScrollText,
  ShieldCheck,
  SlidersHorizontal,
  UserCheck,
  Users,
  Wallet,
} from "lucide-react";
import { AppShell, type NavSection } from "@/components/AppShell";

const icon = "h-4 w-4";

// Grouped by job: people, configuration, security, integrations. Labels match
// each page's heading, so breadcrumbs (built from this list) read the same.
const ADMIN_NAV: NavSection[] = [
  { items: [{ href: "/admin", label: "Overview", icon: <LayoutDashboard className={icon} /> }] },
  {
    label: "People and access",
    items: [
      { href: "/admin/users", label: "Users", icon: <Users className={icon} /> },
      { href: "/admin/regions", label: "Regions and coverage", icon: <MapPinned className={icon} /> },
      { href: "/admin/compliance/access-reviews", label: "Access reviews", icon: <UserCheck className={icon} /> },
    ],
  },
  {
    label: "Configuration",
    items: [
      { href: "/admin/fees", label: "Licence fees", icon: <Banknote className={icon} /> },
      { href: "/admin/ratios", label: "Licensing rules", icon: <SlidersHorizontal className={icon} /> },
      { href: "/admin/subsidy", label: "Subsidy", icon: <Wallet className={icon} /> },
      { href: "/admin/rules", label: "Minimum Standards", icon: <BookOpen className={icon} /> },
    ],
  },
  {
    label: "Security and audit",
    items: [
      { href: "/admin/compliance", label: "Security overview", icon: <ShieldCheck className={icon} /> },
      { href: "/admin/compliance/audit", label: "Audit log", icon: <ScrollText className={icon} /> },
      { href: "/admin/compliance/incidents", label: "Incidents", icon: <AlertTriangle className={icon} /> },
      { href: "/admin/compliance/actions", label: "Action plan", icon: <ListChecks className={icon} /> },
      { href: "/admin/compliance/changes", label: "Change control", icon: <FileText className={icon} /> },
      { href: "/admin/compliance/data-map", label: "Data map", icon: <Database className={icon} /> },
      { href: "/admin/compliance/vendors", label: "Suppliers", icon: <Briefcase className={icon} /> },
    ],
  },
  {
    label: "Integrations",
    items: [
      { href: "/admin/integrations", label: "Connections", icon: <Plug className={icon} /> },
      { href: "/admin/training", label: "Training", icon: <GraduationCap className={icon} /> },
    ],
  },
  {
    label: "Licensing",
    items: [{ href: "/regulator", label: "Licensing console", icon: <ClipboardList className={icon} /> }],
  },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect(loginWithNext());
  if (session.role !== "ADMIN") redirect("/regulator");

  return (
    <AppShell session={session} brandLine="MHSSS Administration" region="All regions" nav={ADMIN_NAV}>
      {children}
    </AppShell>
  );
}
