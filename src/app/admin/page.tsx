import Link from "next/link";
import { ChevronRight, DollarSign, Users, BookOpen, Building } from "lucide-react";
import { prisma } from "@/lib/db";

export default async function AdminConsole() {
  const [tenants, configs, facilities] = await Promise.all([
    prisma.tenant.findMany(),
    prisma.stateConfig.count(),
    prisma.facility.count(),
  ]);
  const tenant = tenants[0];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">State configuration console</h1>
        <p className="text-slate-600 mt-1">
          {tenant?.name ?? "—"} ({tenant?.code}) · {tenant?.agencyName} · {configs} configuration entries · {facilities} facilities under regulation.
        </p>
      </div>

      <div className="rounded-md bg-amber-50 border border-amber-200 p-4 text-sm text-amber-900">
        <strong>Multi-tenant by design.</strong> 95% of state-specific behavior lives in configuration, not code.
        Adding a new state means: adding a tenant row, importing reference data, and tuning policy parameters. No engineering tickets required.
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Card
          href="/admin/fees"
          icon={<DollarSign className="h-6 w-6" />}
          title="Fee schedule"
          body="License fee tiers by license type and capacity. Late-fee policy. Payment-window thresholds."
        />
        <Card
          href="/admin/ratios"
          icon={<Users className="h-6 w-6" />}
          title="Ratio table"
          body="Staff:child ratios and group-size caps by age group. State can be stricter than federal floor."
        />
        <Card
          href="/admin/rules"
          icon={<BookOpen className="h-6 w-6" />}
          title="Indicator library"
          body="Versioned rule library used during inspections. National minimum standards + agency-specific extensions."
        />
        <Card
          href="/admin/tenants"
          icon={<Building className="h-6 w-6" />}
          title="Tenants"
          body="Manage state instances, branding, and contact information."
        />
      </div>
    </div>
  );
}

function Card({
  href,
  icon,
  title,
  body,
}: {
  href: string;
  icon: React.ReactNode;
  title: string;
  body: string;
}) {
  return (
    <Link href={href} className="card card-body group hover:border-accent-500 transition">
      <div className="text-accent-500 mb-2">{icon}</div>
      <div className="font-bold text-navy-900">{title}</div>
      <div className="text-sm text-slate-600 mt-1">{body}</div>
      <div className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-navy-900">
        Open <ChevronRight className="h-4 w-4 group-hover:translate-x-1 transition" />
      </div>
    </Link>
  );
}
