import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, Gavel, HeartHandshake, Home, Landmark, Users } from "lucide-react";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";
import { adoptionScope, CASE_STAFF_ROLES } from "@/lib/adoption";
import { maskName, TYPE_LABEL, type AdoptionStatus } from "@/lib/adoption-statuses";
import { regionLabel, REGIONS } from "@/lib/guyana";
import { fmtDate, fmtRelative } from "@/lib/format";
import { StatTile } from "@/components/ui/stat-tile";
import { EmptyState } from "@/components/ui/empty-state";
import { CaseStatusBadge, CaseTypeBadge, FilterChip } from "./_ui";

export const dynamic = "force-dynamic";

const STAGES: { id: string; label: string; statuses: AdoptionStatus[] }[] = [
  { id: "open", label: "All open", statuses: ["SUBMITTED", "SCREENING", "ASSESSMENT", "BOARD_REVIEW", "DEFERRED", "APPROVED", "COURT_PENDING"] },
  { id: "new", label: "New", statuses: ["SUBMITTED"] },
  { id: "screening", label: "Screening", statuses: ["SCREENING"] },
  { id: "homestudy", label: "Home study", statuses: ["ASSESSMENT"] },
  { id: "board", label: "Board review", statuses: ["BOARD_REVIEW", "DEFERRED"] },
  { id: "court", label: "Court", statuses: ["APPROVED", "COURT_PENDING"] },
  { id: "done", label: "Decided", statuses: ["ORDER_GRANTED", "APPROVED_CARER", "REJECTED", "CLOSED"] },
];

export default async function AdoptionCaseList({
  searchParams,
}: {
  searchParams: { stage?: string; type?: string; region?: string };
}) {
  const session = await getSession();
  if (!session || !CASE_STAFF_ROLES.includes(session.role)) notFound();

  const stage = STAGES.find((s) => s.id === searchParams.stage) ?? STAGES[0];
  const type = searchParams.type === "ADOPTION" || searchParams.type === "FOSTER" ? searchParams.type : undefined;
  const region = session.role === "ADMIN" && REGIONS.some((r) => r.id === searchParams.region) ? searchParams.region : undefined;

  const scope = adoptionScope(session);
  const base = { ...scope, ...(type ? { type } : {}), ...(region ? { regionId: region } : {}) };

  const [cases, grouped] = await Promise.all([
    prisma.adoptionApplication.findMany({
      where: { ...base, status: { in: stage.statuses } },
      orderBy: [{ submittedAt: "asc" }],
      include: {
        applicants: { orderBy: { position: "asc" }, select: { firstName: true, surname: true } },
        children: { orderBy: { position: "asc" }, select: { firstName: true, surname: true } },
      },
    }),
    prisma.adoptionApplication.groupBy({ by: ["status"], where: base, _count: { _all: true } }),
  ]);
  const countOf = (statuses: AdoptionStatus[]) =>
    grouped.filter((g) => statuses.includes(g.status as AdoptionStatus)).reduce((n, g) => n + g._count._all, 0);

  const qs = (over: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const merged = { stage: stage.id, type, region, ...over };
    for (const [k, v] of Object.entries(merged)) if (v && !(k === "stage" && v === "open")) p.set(k, v);
    const s = p.toString();
    return `/regulator/adoption${s ? `?${s}` : ""}`;
  };
  const showRegion = session.role === "ADMIN" || session.regionIds.length > 1;
  const scopeLine =
    session.role === "ADMIN" ? (region ? regionLabel(region) : "All regions") : session.regionIds.map((r) => regionLabel(r)).join(", ");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-display-sm">Adoption and foster care</h1>
        <p className="mt-1 text-base text-muted">{scopeLine}</p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile label="Open cases" value={countOf(STAGES[0].statuses)} tone="info" icon={<Users />} href={qs({ stage: "open" })} />
        <StatTile label="Home study" value={countOf(["ASSESSMENT"])} tone="brand" icon={<Home />} href={qs({ stage: "homestudy" })} />
        <StatTile label="Board review" value={countOf(["BOARD_REVIEW", "DEFERRED"])} tone="warn" icon={<Landmark />} href={qs({ stage: "board" })} />
        <StatTile label="Court" value={countOf(["APPROVED", "COURT_PENDING"])} tone="success" icon={<Gavel />} href={qs({ stage: "court" })} />
      </div>

      <div className="flex flex-col gap-4">
        <nav aria-label="Stage" className="flex flex-wrap gap-2">
          {STAGES.map((s) => (
            <FilterChip key={s.id} label={s.label} href={qs({ stage: s.id })} active={s.id === stage.id} count={countOf(s.statuses)} />
          ))}
        </nav>
        <form method="get" className="grid grid-cols-1 gap-3 sm:grid-cols-[repeat(auto-fit,minmax(12rem,16rem))] sm:items-end">
          {stage.id !== "open" && <input type="hidden" name="stage" value={stage.id} />}
          <div>
            <label htmlFor="f-type" className="label">Type</label>
            <select id="f-type" name="type" defaultValue={type ?? ""} className="input">
              <option value="">All</option>
              <option value="ADOPTION">{TYPE_LABEL.ADOPTION}</option>
              <option value="FOSTER">{TYPE_LABEL.FOSTER}</option>
            </select>
          </div>
          {session.role === "ADMIN" && (
            <div>
              <label htmlFor="f-region" className="label">Region</label>
              <select id="f-region" name="region" defaultValue={region ?? ""} className="input">
                <option value="">All regions</option>
                {REGIONS.map((r) => (
                  <option key={r.id} value={r.id}>Region {r.number}</option>
                ))}
              </select>
            </div>
          )}
          <button type="submit" className="btn-outline">Apply filters</button>
        </form>
      </div>

      {cases.length === 0 ? (
        <EmptyState icon={<HeartHandshake />} title="No cases at this stage" />
      ) : (
        <>
          {/* Phones: stacked cards */}
          <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:hidden">
            {cases.map((c) => (
              <li key={c.id}>
                <Link href={`/regulator/adoption/${c.id}`} className="card block p-4 transition-colors hover:border-primary">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-mono text-sm text-muted">{c.reference}</p>
                      <p className="mt-0.5 truncate text-lg font-semibold text-foreground">
                        {c.applicants.map((a) => `${a.firstName} ${a.surname}`).join(" & ")}
                      </p>
                    </div>
                    <ChevronRight className="mt-1 h-5 w-5 shrink-0 text-muted" aria-hidden="true" />
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <CaseStatusBadge status={c.status} />
                    <CaseTypeBadge type={c.type} />
                    <span className="text-base text-muted">Region {c.regionId.slice(1)}</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>

          {/* Tablets and up: table */}
          <div className="card relative hidden xl:block">
            <table className="table">
              <caption className="sr-only">Cases: {stage.label}</caption>
              <thead>
                <tr>
                  <th scope="col">Case number</th>
                  <th scope="col">Applicants</th>
                  <th scope="col">Children</th>
                  {showRegion && <th scope="col">Region</th>}
                  <th scope="col">Stage</th>
                  <th scope="col">Submitted</th>
                  <th scope="col"><span className="sr-only">Open</span></th>
                </tr>
              </thead>
              <tbody>
                {cases.map((c) => (
                  <tr key={c.id}>
                    <td className="whitespace-nowrap">
                      <span className="block font-mono text-sm text-foreground">{c.reference}</span>
                      <span className="mt-1 block"><CaseTypeBadge type={c.type} /></span>
                    </td>
                    <td className="font-medium text-foreground">
                      {c.applicants.map((a, i) => (
                        <span key={i} className="block">{a.firstName} {a.surname}</span>
                      ))}
                    </td>
                    <td className="tabular whitespace-nowrap">
                      {c.children.length ? c.children.map((k) => maskName(k.firstName, k.surname)).join(", ") : "—"}
                    </td>
                    {showRegion && <td className="whitespace-nowrap">Region {c.regionId.slice(1)}</td>}
                    <td><CaseStatusBadge status={c.status} /></td>
                    <td className="whitespace-nowrap" title={fmtRelative(c.submittedAt)}>{fmtDate(c.submittedAt)}</td>
                    <td className="text-right">
                      <Link href={`/regulator/adoption/${c.id}`} className="btn-outline min-h-[3rem] whitespace-nowrap px-4">
                        Open<span className="sr-only"> {c.reference}</span>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
