import Link from "next/link";
import { ChevronRight, GraduationCap, Users, DollarSign } from "lucide-react";
import { prisma } from "@/lib/db";
import { GenericBadge } from "@/components/StatusBadge";
import { fmtMoney } from "@/lib/format";

export default async function PreKList() {
  const sites = await prisma.preKSite.findMany({
    orderBy: { createdAt: "asc" },
    include: {
      facility: true,
      classes: true,
    },
  });

  const totalEnrollment = sites.reduce(
    (s, site) => s + site.classes.reduce((cs, c) => cs + c.enrollment, 0),
    0
  );
  const totalGrant = sites.reduce(
    (s, site) =>
      s +
      site.classes.reduce(
        (cs, c) => cs + c.enrollment * site.perPupilGrant,
        0
      ),
    0
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <GraduationCap className="h-7 w-7 text-accent-500" /> Pre-K
        </h1>
        <p className="text-slate-600 mt-1">
          {sites.length} site{sites.length === 1 ? "" : "s"} ·{" "}
          {sites.reduce((s, x) => s + x.classes.length, 0)} class
          {sites.reduce((s, x) => s + x.classes.length, 0) === 1 ? "" : "es"} · {totalEnrollment} children enrolled
        </p>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="card card-body">
          <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold">Active sites</div>
          <div className="text-3xl font-bold text-navy-900 mt-1">
            {sites.filter((s) => s.status === "ACTIVE").length}
          </div>
        </div>
        <div className="card card-body">
          <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold inline-flex items-center gap-1">
            <Users className="h-3 w-3" /> Total enrollment
          </div>
          <div className="text-3xl font-bold text-navy-900 mt-1">{totalEnrollment}</div>
        </div>
        <div className="card card-body">
          <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold inline-flex items-center gap-1">
            <DollarSign className="h-3 w-3" /> Annual grant value
          </div>
          <div className="text-3xl font-bold text-navy-900 mt-1">{fmtMoney(totalGrant)}</div>
        </div>
      </div>

      <section>
        <h2 className="text-lg font-bold mb-3">Sites</h2>
        <div className="space-y-4">
          {sites.map((site) => (
            <div key={site.id} className="card overflow-hidden">
              <div className="card-body">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-3">
                      <h3 className="text-lg font-bold text-navy-900">{site.siteName}</h3>
                      <GenericBadge
                        tone={
                          site.status === "ACTIVE"
                            ? "success"
                            : site.status === "PROBATION"
                            ? "danger"
                            : "info"
                        }
                      >
                        {site.status}
                      </GenericBadge>
                    </div>
                    <div className="text-sm text-slate-600 mt-0.5">
                      Hosted at {site.facility.name} · {site.facility.city}, {site.facility.state}
                    </div>
                  </div>
                  <div className="text-right text-sm">
                    <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold">Per-pupil grant</div>
                    <div className="font-bold text-lg">{fmtMoney(site.perPupilGrant)}</div>
                  </div>
                </div>

                <div className="mt-4 overflow-hidden rounded border border-slate-200">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Class</th>
                        <th>Lead teacher</th>
                        <th>Assistant</th>
                        <th>Enroll. / Cap.</th>
                        <th>Schedule</th>
                      </tr>
                    </thead>
                    <tbody>
                      {site.classes.map((c) => (
                        <tr key={c.id}>
                          <td className="font-medium text-navy-900">{c.className}</td>
                          <td>{c.leadTeacher}</td>
                          <td>{c.assistantTeacher ?? "—"}</td>
                          <td>
                            <span
                              className={`font-semibold ${
                                c.enrollment === c.capacity
                                  ? "text-amber-700"
                                  : "text-slate-700"
                              }`}
                            >
                              {c.enrollment}
                            </span>
                            <span className="text-slate-400"> / {c.capacity}</span>
                          </td>
                          <td className="text-xs text-slate-600">{c.scheduleNote}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
