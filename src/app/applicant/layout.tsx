import { redirect } from "next/navigation";
import { Home, FilePlus, FileText, HelpCircle, Award } from "lucide-react";
import { getSession } from "@/lib/session";
import { AppShell } from "@/components/AppShell";

export default async function ApplicantLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.role !== "APPLICANT" && session.role !== "ADMIN") {
    redirect("/regulator");
  }
  return (
    <AppShell
      session={session}
      brandLine="Provider Portal"
      nav={[
        { href: "/applicant", label: "Dashboard", icon: <Home className="h-4 w-4" /> },
        { href: "/applicant/apply", label: "New application", icon: <FilePlus className="h-4 w-4" /> },
        { href: "/applicant", label: "My applications", icon: <FileText className="h-4 w-4" /> },
        { href: "/applicant/nieer", label: "My NIEER snapshot", icon: <Award className="h-4 w-4" /> },
        { href: "/help", label: "Help & resources", icon: <HelpCircle className="h-4 w-4" /> },
      ]}
    >
      {children}
    </AppShell>
  );
}
