import { FilePlus, HelpCircle, Home, Users } from "lucide-react";
import type { NavItem } from "@/components/AppShell";

/** Provider portal navigation, shared by the applicant layout and the help page. */
export const PROVIDER_NAV: NavItem[] = [
  { href: "/applicant", label: "Dashboard", icon: <Home className="h-4 w-4" /> },
  { href: "/applicant/apply", label: "Apply for a licence", icon: <FilePlus className="h-4 w-4" /> },
  { href: "/applicant/staff", label: "Staff and training", icon: <Users className="h-4 w-4" /> },
  { href: "/help", label: "Help", icon: <HelpCircle className="h-4 w-4" /> },
];
