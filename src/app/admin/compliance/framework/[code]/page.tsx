import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, ShieldCheck } from "lucide-react";
import { prisma } from "@/lib/db";
import { GenericBadge } from "@/components/StatusBadge";
import { FRAMEWORK_LABEL, STATUS_TONE, type ImplementationStatus } from "@/lib/compliance/controls";

export const dynamic = "force-dynamic";

export default async function FrameworkDetail({
  params,
}: {
  params: { code: string };
}) {
  const label = FRAMEWORK_LABEL[params.code];
  if (!label) notFound();
  const controls = await prisma.complianceControl.findMany({
    where: { framework: params.code },
    orderBy: [{ family: "asc" }, { controlCode: "asc" }],
  });

  // Group by family
  const groups = new Map<string, typeof controls>();
  for (const c of controls) {
    const key = c.family ?? "Other";
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(c);
  }

  return (
    <div className="space-y-6">
      <div>
        <Link href="/admin/compliance" className="text-sm text-navy-700 hover:underline">
          <ChevronLeft className="inline h-3 w-3" /> Compliance &amp; Security
        </Link>
        <h1 className="text-3xl font-bold mt-2 flex items-center gap-2">
          <ShieldCheck className="h-7 w-7 text-accent-500" /> {label}
        </h1>
        <p className="text-slate-600 mt-1">
          {controls.length} controls in scope.  Each row links to its evidence pointer where one
          exists; placeholders are clearly tagged.
        </p>
      </div>

      <div className="space-y-6">
        {Array.from(groups.entries()).map(([family, rows]) => (
          <section key={family}>
            <h2 className="text-lg font-bold mb-2">{family}</h2>
            <div className="card overflow-hidden">
              <table className="table">
                <thead>
                  <tr>
                    <th>Control</th>
                    <th>Title</th>
                    <th>Status</th>
                    <th>Implementation note</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((c) => (
                    <tr key={c.id}>
                      <td className="font-mono text-xs whitespace-nowrap">{c.controlCode}</td>
                      <td>
                        <div className="font-medium text-navy-900">{c.title}</div>
                        <div className="text-xs text-slate-600 mt-0.5">{c.description}</div>
                      </td>
                      <td className="whitespace-nowrap">
                        <GenericBadge
                          tone={STATUS_TONE[c.implementationStatus as ImplementationStatus] ?? "neutral"}
                        >
                          {c.implementationStatus}
                        </GenericBadge>
                        {c.inheritedFrom && (
                          <div className="text-xs text-slate-500 mt-1">from {c.inheritedFrom}</div>
                        )}
                      </td>
                      <td className="text-xs text-slate-700 max-w-md">
                        {c.notes ?? "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
