import Link from "next/link";
import { CalendarDays, ChevronRight, MapPin } from "lucide-react";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";
import { GenericBadge } from "@/components/StatusBadge";
import { fmtDateTime, fmtRelative } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function SchedulePage() {
  const session = (await getSession())!;
  const where = session.role === "ADMIN" ? {} : { inspectorId: session.userId };
  const upcoming = await prisma.inspection.findMany({
    where: { ...where, completedAt: null },
    orderBy: { scheduledFor: "asc" },
    include: { application: { select: { centerName: true, licenseType: true, city: true, state: true } } },
  });

  // Group by day
  const byDay = new Map<string, typeof upcoming>();
  for (const i of upcoming) {
    const key = new Date(i.scheduledFor).toLocaleDateString();
    if (!byDay.has(key)) byDay.set(key, []);
    byDay.get(key)!.push(i);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <CalendarDays className="h-7 w-7 text-accent-500" /> Schedule
        </h1>
        <p className="text-slate-600 mt-1">{upcoming.length} upcoming inspection{upcoming.length === 1 ? "" : "s"}.</p>
      </div>

      {byDay.size === 0 ? (
        <div className="card card-body text-center text-slate-500 py-12">
          No upcoming inspections. As regulators schedule new inspections, they will appear here.
        </div>
      ) : (
        Array.from(byDay.entries()).map(([day, items]) => (
          <section key={day}>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 mb-2">
              {day} · {items.length} inspection{items.length === 1 ? "" : "s"}
            </h2>
            <div className="space-y-2">
              {items.map((i) => (
                <Link
                  key={i.id}
                  href={`/inspector/inspections/${i.id}`}
                  className="card card-body flex items-center justify-between hover:shadow-md transition"
                >
                  <div>
                    <div className="font-bold text-navy-900">{i.application.centerName}</div>
                    <div className="text-sm text-slate-600 mt-0.5 flex items-center gap-3">
                      <span>{fmtDateTime(i.scheduledFor)}</span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3" /> {i.application.city}, {i.application.state}
                      </span>
                      <span>·</span>
                      <span>{i.application.licenseType}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <GenericBadge tone="info">{fmtRelative(i.scheduledFor)}</GenericBadge>
                    <ChevronRight className="h-4 w-4 text-slate-400" />
                  </div>
                </Link>
              ))}
            </div>
          </section>
        ))
      )}
    </div>
  );
}
