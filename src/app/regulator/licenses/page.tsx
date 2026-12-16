import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";
import { licenceScope } from "@/lib/scope";
import { GenericBadge } from "@/components/StatusBadge";
import { fmtDate, fmtMoney } from "@/lib/format";

export default async function LicensesPage() {
  const session = (await getSession())!;
  const licenses = await prisma.license.findMany({
    where: licenceScope(session),
    orderBy: { issuedAt: "desc" },
    include: {
      facility: true,
      application: { include: { applicant: { select: { name: true } } } },
    },
  });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-3xl font-bold">Licenses</h1>
        <p className="text-slate-600 mt-1">{licenses.length} license{licenses.length === 1 ? "" : "s"} on file.</p>
      </div>

      <div className="card overflow-hidden">
        <table className="table">
          <thead>
            <tr>
              <th>License #</th>
              <th>Facility</th>
              <th>Type</th>
              <th>Status</th>
              <th>Capacity</th>
              <th>Issued</th>
              <th>Expires</th>
              <th>Fee</th>
              <th>Owner</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {licenses.length === 0 ? (
              <tr>
                <td colSpan={10} className="text-center text-slate-500 py-12 italic">
                  No licenses issued yet.
                </td>
              </tr>
            ) : (
              licenses.map((l) => (
                <tr key={l.id}>
                  <td className="font-mono text-sm">{l.licenseNumber}</td>
                  <td className="font-medium text-navy-900">{l.facility.name}</td>
                  <td>{l.licenseType}</td>
                  <td>
                    <GenericBadge tone={l.status === "ACTIVE" ? "success" : "neutral"}>
                      {l.status}
                    </GenericBadge>
                  </td>
                  <td>{l.capacity}</td>
                  <td className="text-slate-500">{fmtDate(l.issuedAt)}</td>
                  <td className="text-slate-500">{fmtDate(l.expiresAt)}</td>
                  <td>
                    {fmtMoney(l.feeAmount)}{" "}
                    {l.feePaidAt ? (
                      <GenericBadge tone="success">Paid</GenericBadge>
                    ) : (
                      <GenericBadge tone="warn">Pending</GenericBadge>
                    )}
                  </td>
                  <td className="text-slate-600">{l.application.applicant.name}</td>
                  <td className="text-right">
                    <Link
                      href={`/regulator/applications/${l.applicationId}`}
                      className="inline-flex items-center gap-1 text-sm font-semibold text-navy-900 hover:underline"
                    >
                      View <ChevronRight className="h-4 w-4" />
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
