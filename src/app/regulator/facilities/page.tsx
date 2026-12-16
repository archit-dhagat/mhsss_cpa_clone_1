import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";
import { facilityScope } from "@/lib/scope";
import { GenericBadge } from "@/components/StatusBadge";
import { fmtDate } from "@/lib/format";

export default async function FacilitiesPage() {
  const session = (await getSession())!;
  const facilities = await prisma.facility.findMany({
    where: facilityScope(session),
    orderBy: { name: "asc" },
    include: {
      owner: { select: { name: true } },
      licenses: { orderBy: { issuedAt: "desc" }, take: 1 },
    },
  });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-3xl font-bold">Facilities</h1>
        <p className="text-slate-600 mt-1">
          {facilities.length} facilit{facilities.length === 1 ? "y" : "ies"} on file.
        </p>
      </div>

      <div className="card overflow-hidden">
        <table className="table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Type</th>
              <th>Address</th>
              <th>County</th>
              <th>Capacity</th>
              <th>Status</th>
              <th>License #</th>
              <th>Owner</th>
            </tr>
          </thead>
          <tbody>
            {facilities.length === 0 ? (
              <tr>
                <td colSpan={8} className="text-center text-slate-500 py-12 italic">
                  No facilities yet.
                </td>
              </tr>
            ) : (
              facilities.map((f) => (
                <tr key={f.id}>
                  <td className="font-medium text-navy-900">{f.name}</td>
                  <td>{f.licenseType}</td>
                  <td className="text-slate-600">
                    {f.addressLine1}, {f.city} {f.zip}
                  </td>
                  <td>{f.county}</td>
                  <td>{f.capacity}</td>
                  <td>
                    <GenericBadge
                      tone={
                        f.status === "ACTIVE"
                          ? "success"
                          : f.status === "PENDING"
                          ? "warn"
                          : "neutral"
                      }
                    >
                      {f.status}
                    </GenericBadge>
                  </td>
                  <td className="font-mono text-xs">
                    {f.licenses[0]?.licenseNumber ?? "—"}
                  </td>
                  <td className="text-slate-600">{f.owner.name}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
