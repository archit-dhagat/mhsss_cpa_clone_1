import { notFound } from "next/navigation";
import Link from "next/link";
import { Shield, ChevronLeft, MapPin, Users, Calendar, Phone, Mail, ScrollText, ClipboardCheck } from "lucide-react";
import { prisma } from "@/lib/db";
import { GenericBadge } from "@/components/StatusBadge";
import { fmtDate } from "@/lib/format";

export default async function FacilityDetail({ params }: { params: { id: string } }) {
  const facility = await prisma.facility.findUnique({
    where: { id: params.id },
    include: {
      licenses: { orderBy: { issuedAt: "desc" } },
      applications: {
        include: {
          inspections: {
            orderBy: { completedAt: "desc" },
            take: 5,
          },
        },
      },
    },
  });
  if (!facility || facility.status !== "ACTIVE") notFound();

  const license = facility.licenses[0];
  const inspections = facility.applications.flatMap((a) => a.inspections).filter((i) => i.completedAt);

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-navy-900 text-white">
        <div className="max-w-5xl mx-auto px-6 py-5 flex items-center justify-between">
          <Link href="/search" className="flex items-center gap-2">
            <Shield className="h-6 w-6 text-accent-500" />
            <div>
              <div className="text-lg font-bold">Aegis</div>
              <div className="text-xs text-navy-200 -mt-0.5">Public Provider Directory</div>
            </div>
          </Link>
          <Link href="/search" className="text-sm text-navy-100 hover:text-white inline-flex items-center gap-1">
            <ChevronLeft className="h-4 w-4" /> Back to search
          </Link>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-8 space-y-6">
        {/* Hero */}
        <div className="card">
          <div className="card-body">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h1 className="text-3xl font-bold">{facility.name}</h1>
                <div className="text-sm text-slate-600 mt-1 flex items-center gap-2">
                  <MapPin className="h-3.5 w-3.5" />
                  {facility.addressLine1}, {facility.city}, {facility.state} {facility.zip}
                </div>
                <div className="text-sm text-slate-600 mt-0.5">{facility.county} County</div>
              </div>
              <div className="flex flex-col items-end gap-2">
                <GenericBadge tone="success">License active</GenericBadge>
                <GenericBadge tone="info">
                  {facility.licenseType === "CCLC" ? "Child Care Learning Center" : "Family Child Care Learning Home"}
                </GenericBadge>
              </div>
            </div>
            <div className="mt-6 grid grid-cols-4 gap-4">
              <Stat
                icon={<Users className="h-4 w-4" />}
                label="Capacity"
                value={String(facility.capacity)}
              />
              <Stat
                icon={<ScrollText className="h-4 w-4" />}
                label="License #"
                value={license?.licenseNumber ?? "—"}
              />
              <Stat
                icon={<Calendar className="h-4 w-4" />}
                label="Issued"
                value={fmtDate(license?.issuedAt)}
              />
              <Stat
                icon={<Calendar className="h-4 w-4" />}
                label="Expires"
                value={fmtDate(license?.expiresAt)}
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-6">
          <div className="col-span-2 space-y-6">
            <div className="card">
              <div className="card-header"><h3 className="font-bold">Ages served</h3></div>
              <div className="card-body text-slate-700">{facility.ages || "Not specified"}</div>
            </div>
            <div className="card">
              <div className="card-header">
                <h3 className="font-bold">Inspection history</h3>
              </div>
              <div className="card-body">
                {inspections.length === 0 ? (
                  <div className="text-sm text-slate-500 italic">No completed inspections to show.</div>
                ) : (
                  <ul className="space-y-2">
                    {inspections.map((i) => (
                      <li key={i.id} className="flex items-center gap-3 border-b border-slate-100 pb-2 last:border-0">
                        <ClipboardCheck className="h-4 w-4 text-slate-400" />
                        <div className="flex-1">
                          <div className="text-sm font-medium">{fmtDate(i.completedAt)}</div>
                          {i.notes && <div className="text-xs text-slate-500">{i.notes}</div>}
                        </div>
                        <GenericBadge
                          tone={
                            i.outcome === "PASSED"
                              ? "success"
                              : i.outcome === "PASSED_WITH_DEFICIENCIES"
                              ? "warn"
                              : "danger"
                          }
                        >
                          {i.outcome ?? "—"}
                        </GenericBadge>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>

          <aside className="space-y-6">
            <div className="card">
              <div className="card-header"><h3 className="font-bold">Contact</h3></div>
              <div className="card-body space-y-2 text-sm">
                {facility.phone ? (
                  <div className="flex items-center gap-2">
                    <Phone className="h-3.5 w-3.5 text-slate-400" />
                    {facility.phone}
                  </div>
                ) : null}
                {facility.email ? (
                  <div className="flex items-center gap-2">
                    <Mail className="h-3.5 w-3.5 text-slate-400" />
                    {facility.email}
                  </div>
                ) : null}
                {!facility.phone && !facility.email && (
                  <div className="text-slate-500 italic">Not provided</div>
                )}
              </div>
            </div>
          </aside>
        </div>
      </main>

      <footer className="border-t border-slate-200 py-6 text-center text-xs text-slate-500">
        Aegis Public Provider Directory
      </footer>
    </div>
  );
}

function Stat({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
      <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold flex items-center gap-1">
        {icon} {label}
      </div>
      <div className="font-bold text-navy-900 mt-1">{value}</div>
    </div>
  );
}
