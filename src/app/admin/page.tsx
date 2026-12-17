import Link from "next/link";
import { ChevronRight, Banknote, SlidersHorizontal, BookOpen, MapPinned, ShieldCheck, Users } from "lucide-react";
import { prisma } from "@/lib/db";
import { StatTile } from "@/components/ui/stat-tile";

export const dynamic = "force-dynamic";

const LINKS = [
  { href: "/admin/users", label: "Users", icon: <Users /> },
  { href: "/admin/fees", label: "Licence fees", icon: <Banknote /> },
  { href: "/admin/ratios", label: "Licensing rules", icon: <SlidersHorizontal /> },
  { href: "/admin/rules", label: "Minimum Standards", icon: <BookOpen /> },
  { href: "/admin/regions", label: "Regions", icon: <MapPinned /> },
  { href: "/admin/compliance", label: "Security and audit", icon: <ShieldCheck /> },
];

export default async function AdminOverview() {
  const [centres, officers, inspectors, open] = await Promise.all([
    prisma.facility.count({ where: { status: "ACTIVE" } }),
    prisma.user.count({ where: { role: "REGULATOR", status: "ACTIVE" } }),
    prisma.user.count({ where: { role: "INSPECTOR", status: "ACTIVE" } }),
    prisma.application.count({ where: { status: { notIn: ["DRAFT", "LICENSED", "REFUSED", "REVOKED", "WITHDRAWN"] } } }),
  ]);

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-semibold">Administration</h1>
      <section aria-label="Summary" className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-4">
        <StatTile label="Licensed centres" value={centres} tone="success" />
        <StatTile label="Open applications" value={open} tone="info" />
        <StatTile label="Licensing officers" value={officers} tone="brand" href="/admin/users?role=REGULATOR&status=ACTIVE" />
        <StatTile label="Inspectors" value={inspectors} tone="brand" href="/admin/users?role=INSPECTOR&status=ACTIVE" />
      </section>
      <nav aria-label="Settings">
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {LINKS.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                className="card flex min-h-[4.5rem] items-center gap-3 px-5 py-4 text-lg font-semibold text-foreground transition-colors hover:border-line-strong"
              >
                <span className="text-brand-700 [&>svg]:h-6 [&>svg]:w-6" aria-hidden="true">
                  {l.icon}
                </span>
                <span className="flex-1">{l.label}</span>
                <ChevronRight className="h-5 w-5 text-ink-400" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
