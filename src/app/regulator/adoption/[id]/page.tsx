import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { ArrowLeft, FileText, Gavel, Landmark, Home as HomeIcon, Lock, ShieldAlert } from "lucide-react";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";
import { canStaffAccessRegion, caseClearanceFlags, CASE_STAFF_ROLES } from "@/lib/adoption";
import { CLEARANCE_TONE } from "@/app/regulator/background-checks/clearance";
import { Badge } from "@/components/ui/badge";
import {
  ADOPTION_STATUS_LABEL,
  CASE_CATEGORY_LABEL,
  MARITAL_LABEL,
  MEDICAL_SUBJECT_LABEL,
  isAdoptionStatus,
  nextActionFor,
  stageIndex,
  stagesFor,
  transitionsFor,
  type AdoptionStatus,
} from "@/lib/adoption-statuses";
import { regionLabel } from "@/lib/guyana";
import { fmtDate, fmtDateTime } from "@/lib/format";
import { audit } from "@/lib/compliance/audit";
import { StageTracker } from "@/components/ui/stage-tracker";
import { Timeline } from "@/components/ui/timeline";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CaseStatusBadge, CaseTypeBadge, Facts } from "../_ui";
import { CaseActions } from "./CaseActions";
import { NoteForm } from "./NoteForm";
import { ViewDocumentButton } from "@/components/ui/ViewDocumentButton";
import { AcceptedTip } from "@/components/ui/InfoTip";
import { MEDICAL_FITNESS_ACCEPTED, MEDICAL_FITNESS_LABEL } from "@/lib/documents";

export const dynamic = "force-dynamic";

function age(dob: Date): string {
  const now = new Date();
  let y = now.getFullYear() - dob.getFullYear();
  const m = now.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < dob.getDate())) y--;
  return `${y}`;
}

const SEX: Record<string, string> = { MALE: "Male", FEMALE: "Female" };

export default async function AdoptionCaseFile({ params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session || !CASE_STAFF_ROLES.includes(session.role)) notFound();

  const c = await prisma.adoptionApplication.findUnique({
    where: { id: params.id },
    include: {
      applicants: { orderBy: { position: "asc" } },
      references: { orderBy: { position: "asc" } },
      children: { orderBy: { position: "asc" } },
      birthParents: true,
      medicals: { orderBy: { receivedAt: "asc" } },
      homeStudies: { orderBy: { createdAt: "desc" } },
      boardDecisions: { orderBy: { createdAt: "desc" } },
      courtOrders: { orderBy: { createdAt: "desc" } },
      events: { orderBy: { createdAt: "desc" } },
      notes: { orderBy: { createdAt: "desc" } },
    },
  });
  if (!c || !canStaffAccessRegion(session, c.regionId)) notFound();

  // Every view of a case file is audited.
  const h = headers();
  await audit({
    action: "READ",
    resourceType: "AdoptionApplication",
    resourceId: c.id,
    actorId: session.userId,
    actorEmail: session.email,
    actorRole: session.role,
    classification: "PII",
    context: { reference: c.reference, status: c.status },
    ipAddress: h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
    userAgent: h.get("user-agent"),
    frameworks: ["NIST_AU-2"],
  });

  const userIds = Array.from(
    new Set(
      [
        c.assignedOfficerId,
        c.applicantUserId,
        ...c.events.map((e) => e.actorId),
        ...c.notes.map((n) => n.authorId),
        ...c.homeStudies.map((x) => x.officerId),
        ...c.boardDecisions.map((x) => x.recordedById),
        ...c.courtOrders.map((x) => x.recordedById),
      ].filter((x): x is string => !!x)
    )
  );
  const [users, views, clearance] = await Promise.all([
    prisma.user.findMany({ where: { id: { in: userIds } }, select: { id: true, name: true } }),
    prisma.auditLog.findMany({
      where: { resourceType: "AdoptionApplication", resourceId: c.id, action: "READ" },
      orderBy: { occurredAt: "desc" },
      take: 8,
      select: { id: true, actorEmail: true, actorRole: true, occurredAt: true },
    }),
    caseClearanceFlags(c.id, c.applicantUserId),
  ]);
  const nameOf = (id: string | null | undefined) => users.find((u) => u.id === id)?.name ?? "—";

  const status = c.status as AdoptionStatus;
  const stages = stagesFor(c.type);
  const failed = status === "REJECTED" || (status === "CLOSED" && c.courtOrders.length === 0);
  const next = nextActionFor(c.type, status, c.homeStudies.length > 0);
  const allowed = isAdoptionStatus(status) ? transitionsFor(c.type)[status] : [];
  const childName = (pos: number | null) => {
    const k = c.children.find((x) => x.position === pos);
    return k ? `${k.firstName} ${k.surname}` : "Child";
  };
  const mother = c.birthParents.find((p) => p.parent === "MOTHER");
  const father = c.birthParents.find((p) => p.parent === "FATHER");
  const closed = status === "REJECTED" || status === "CLOSED";

  return (
    <div className="space-y-6">
      <Link href="/regulator/adoption" className="btn-ghost -ml-3 text-brand-700">
        <ArrowLeft className="h-5 w-5" aria-hidden="true" />
        All cases
      </Link>

      <header className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <CaseTypeBadge type={c.type} />
          <CaseStatusBadge status={c.status} />
          <span className="inline-flex items-center gap-1 text-sm text-muted">
            <Lock className="h-4 w-4" aria-hidden="true" />
            Confidential
          </span>
        </div>
        <h1 className="text-display-sm break-words">{c.applicants.map((a) => `${a.firstName} ${a.surname}`).join(" & ")}</h1>
        <p className="font-mono text-base text-muted">{c.reference}</p>
      </header>

      {clearance.length > 0 && (
        <section
          aria-labelledby="clearance-warning"
          className="rounded-lg border border-danger-200 border-l-4 border-l-danger-600 bg-danger-50 p-5 sm:p-6"
        >
          <h2 id="clearance-warning" className="flex items-center gap-2 text-lg font-semibold text-danger-700">
            <ShieldAlert className="h-5 w-5 shrink-0" aria-hidden="true" />
            Police clearance not cleared
          </h2>
          <ul className="mt-3 space-y-2">
            {clearance.map((f) => (
              <li key={f.checkId} className="flex flex-wrap items-center gap-x-3 gap-y-1 text-base text-foreground">
                <span className="font-semibold">{f.name}</span>
                <Badge tone={CLEARANCE_TONE[f.stage]} dot>{f.label}</Badge>
                <Link href={`/regulator/background-checks/${f.checkId}`} className="font-medium text-brand-700 underline">
                  View clearance
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-base text-ink-700">Review before approving or registering as carer.</p>
        </section>
      )}

      <div className="card p-5 sm:p-6">
        <StageTracker
          stages={stages.map((s) => ({ id: s.id, label: s.label }))}
          currentIndex={stageIndex(c.type, status)}
          failed={failed}
          failedLabel={ADOPTION_STATUS_LABEL[status]}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 lg:order-2">
          <CaseActions
            caseId={c.id}
            type={c.type}
            status={status}
            next={next}
            canReject={allowed.includes("REJECTED") && !(c.type !== "FOSTER" && status === "BOARD_REVIEW")}
            canClose={allowed.includes("CLOSED") && !(next.kind === "transition" && next.to === "CLOSED")}
            caseCategory={c.caseCategory}
            closed={closed}
            clearance={clearance}
          />
        </div>

        <div className="min-w-0 lg:order-1">
          <Tabs defaultValue="summary">
            <TabsList aria-label="Case file sections">
              <TabsTrigger value="summary">Summary</TabsTrigger>
              <TabsTrigger value="people">People</TabsTrigger>
              <TabsTrigger value="documents">Documents</TabsTrigger>
              <TabsTrigger value="decisions">Decisions</TabsTrigger>
              <TabsTrigger value="history">History</TabsTrigger>
            </TabsList>

            <TabsContent value="summary" className="space-y-6">
              <section className="card p-5 sm:p-6">
                <h2 className="mb-2 text-xl font-semibold">Case</h2>
                <Facts
                  rows={[
                    ["Region", regionLabel(c.regionId)],
                    ["Case category", CASE_CATEGORY_LABEL[c.caseCategory] ?? c.caseCategory],
                    ["Marital status", MARITAL_LABEL[c.maritalStatus] ?? c.maritalStatus],
                    ["Submitted", fmtDate(c.submittedAt)],
                    ["Declaration", `Accepted ${fmtDate(c.declarationAcceptedAt)}`],
                    ["Officer", nameOf(c.assignedOfficerId)],
                  ]}
                />
              </section>
              <section className="card p-5 sm:p-6">
                <h2 className="mb-3 text-xl font-semibold">Children</h2>
                {c.children.length === 0 ? (
                  <p className="text-base text-muted">None named</p>
                ) : (
                  <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {c.children.map((k) => (
                      <li key={k.id} className="rounded-lg border border-line p-4">
                        <p className="text-lg font-semibold text-foreground">{k.firstName} {k.surname}</p>
                        <p className="mt-1 text-base text-muted">
                          {SEX[k.gender]} · {fmtDate(k.dateOfBirth)} · age {age(k.dateOfBirth)}
                          {k.countryOfBirth ? ` · born in ${k.countryOfBirth}` : ""}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
                {(c.childCurrentCaregiver || c.reasonForApplication) && (
                  <Facts
                    className="mt-4"
                    rows={[
                      ["Current caregiver", c.childCurrentCaregiver],
                      ["Relationship", c.caregiverRelationship],
                      ["Current address", c.childCurrentAddress],
                      ["Reason", c.reasonForApplication],
                    ]}
                  />
                )}
              </section>
            </TabsContent>

            <TabsContent value="people" className="space-y-6">
              {c.applicants.map((a) => (
                <section key={a.id} className="card p-5 sm:p-6">
                  <h2 className="mb-2 text-xl font-semibold">Applicant {a.position}: {a.firstName} {a.surname}</h2>
                  <Facts
                    rows={[
                      ["Sex", SEX[a.sex]],
                      ["Date of birth", `${fmtDate(a.dateOfBirth)} (age ${age(a.dateOfBirth)})`],
                      ["Occupation", a.occupation],
                      ["Address", `${a.address}, ${a.country}`],
                      ...(a.address2 ? ([["Second address", `${a.address2}${a.country2 ? `, ${a.country2}` : ""}`]] as [string, string][]) : []),
                      ["Telephone", a.telephone],
                      ["Email", a.email],
                      ["Country of birth", a.countryOfBirth],
                      ["Nationality", a.nationality],
                      ["Ethnic origin", a.ethnicOrigin],
                      ["Religion", a.religion],
                      ["Relationship to child", a.relationshipToChild],
                    ]}
                  />
                </section>
              ))}
              <section className="card p-5 sm:p-6">
                <h2 className="mb-2 text-xl font-semibold">Birth parents</h2>
                {[mother, father].map((p, i) =>
                  p ? (
                    <div key={p.id} className={i ? "mt-4" : ""}>
                      <h3 className="text-lg font-semibold">{p.parent === "MOTHER" ? "Mother" : "Father"}</h3>
                      <Facts
                        rows={[
                          ["Name", [p.firstName, p.middleName, p.surname].filter(Boolean).join(" ")],
                          ["Date of birth", p.dateOfBirth ? fmtDate(p.dateOfBirth) : null],
                          ["Country of birth", p.countryOfBirth],
                          ["Relationship", p.relationshipToApplicant],
                          ["Last known address", p.lastKnownAddress],
                          ...(p.deceased
                            ? ([["Deceased", `${p.dateOfDeath ? fmtDate(p.dateOfDeath) : "Date not given"}${p.causeOfDeath ? ` · ${p.causeOfDeath}` : ""}`]] as [string, string][])
                            : []),
                        ]}
                      />
                    </div>
                  ) : null
                )}
                {!mother && !father && <p className="text-base text-muted">Not given</p>}
              </section>
              <section className="card p-5 sm:p-6">
                <h2 className="mb-2 text-xl font-semibold">References</h2>
                {c.references.map((r) => (
                  <Facts
                    key={r.id}
                    className={r.position > 1 ? "mt-4" : ""}
                    rows={[
                      [`Reference ${r.position}`, `${r.name}, ${r.profession}`],
                      ["Address", r.address],
                      ["Contact", [r.localContact, r.overseasContact, r.email].filter(Boolean).join(" · ")],
                    ]}
                  />
                ))}
              </section>
            </TabsContent>

            <TabsContent value="documents">
              <section className="card p-5 sm:p-6">
                <h2 className="mb-3 flex items-center gap-1 text-xl font-semibold">
                  {MEDICAL_FITNESS_LABEL}
                  <AcceptedTip name={MEDICAL_FITNESS_LABEL} accepted={MEDICAL_FITNESS_ACCEPTED} />
                </h2>
                {c.medicals.length === 0 ? (
                  <p className="text-base text-muted">None received</p>
                ) : (
                  <ul className="divide-y divide-line rounded-lg border border-line">
                    {c.medicals.map((m) => (
                      <li key={m.id} className="flex flex-wrap items-start gap-3 px-4 py-3">
                        <FileText className="mt-0.5 h-5 w-5 shrink-0 text-brand-700" aria-hidden="true" />
                        <div className="min-w-0 flex-1">
                          <p className="text-base font-medium text-foreground">
                            {m.subject === "CHILD" ? childName(m.childPosition) : MEDICAL_SUBJECT_LABEL[m.subject]}
                          </p>
                          <p className="text-base text-muted">{m.doctorName} · examined {fmtDate(m.examinedOn)}</p>
                          <p className="truncate font-mono text-sm text-ink-700">{m.fileName}</p>
                        </div>
                        <ViewDocumentButton name={m.fileName} className="self-center" />
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </TabsContent>

            <TabsContent value="decisions" className="space-y-6">
              <section className="card p-5 sm:p-6">
                <h2 className="mb-2 flex items-center gap-2 text-xl font-semibold"><HomeIcon className="h-5 w-5 text-brand-700" aria-hidden="true" />Home study</h2>
                {c.homeStudies.length === 0 ? (
                  <p className="text-base text-muted">Not recorded</p>
                ) : (
                  c.homeStudies.map((hs) => (
                    <Facts
                      key={hs.id}
                      rows={[
                        ["Visit", fmtDate(hs.visitDate)],
                        ["Officer", nameOf(hs.officerId)],
                        ["Recommendation", hs.recommendation === "RECOMMEND" ? "Recommended" : "Not recommended"],
                        ["Summary", <span key="s" className="whitespace-pre-line font-normal">{hs.summary}</span>],
                      ]}
                    />
                  ))
                )}
              </section>
              {c.type !== "FOSTER" && (
                <>
                  <section className="card p-5 sm:p-6">
                    <h2 className="mb-2 flex items-center gap-2 text-xl font-semibold"><Landmark className="h-5 w-5 text-brand-700" aria-hidden="true" />Adoption Board</h2>
                    {c.boardDecisions.length === 0 ? (
                      <p className="text-base text-muted">No decision yet</p>
                    ) : (
                      c.boardDecisions.map((b) => (
                        <Facts
                          key={b.id}
                          className="mb-2"
                          rows={[
                            ["Decision", b.decision === "APPROVE" ? "Approved" : b.decision === "DEFER" ? "Deferred" : "Not approved"],
                            ["Meeting", fmtDate(b.meetingDate)],
                            ["Reason", b.reason],
                            ["Recorded by", nameOf(b.recordedById)],
                          ]}
                        />
                      ))
                    )}
                  </section>
                  <section className="card p-5 sm:p-6">
                    <h2 className="mb-2 flex items-center gap-2 text-xl font-semibold"><Gavel className="h-5 w-5 text-brand-700" aria-hidden="true" />Court order</h2>
                    {c.courtOrders.length === 0 ? (
                      <p className="text-base text-muted">Not recorded</p>
                    ) : (
                      c.courtOrders.map((o) => (
                        <Facts
                          key={o.id}
                          rows={[
                            ["Court", o.court],
                            ["Order number", <span key="n" className="font-mono">{o.orderNumber}</span>],
                            ["Order date", fmtDate(o.orderDate)],
                            ["Recorded by", nameOf(o.recordedById)],
                          ]}
                        />
                      ))
                    )}
                  </section>
                </>
              )}
            </TabsContent>

            <TabsContent value="history" className="space-y-6">
              <section className="card p-5 sm:p-6">
                <h2 className="mb-3 text-xl font-semibold">Notes</h2>
                {!closed && <NoteForm caseId={c.id} />}
                {c.notes.length > 0 && (
                  <ul className="mt-4 space-y-3">
                    {c.notes.map((n) => (
                      <li key={n.id} className="rounded-lg border border-line bg-ink-50 px-4 py-3">
                        <p className="whitespace-pre-line text-base text-foreground">{n.body}</p>
                        <p className="mt-1 text-sm text-muted">{nameOf(n.authorId)} · {fmtDateTime(n.createdAt)}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
              <section className="card p-5 sm:p-6">
                <h2 className="mb-4 text-xl font-semibold">Timeline</h2>
                <Timeline
                  items={c.events.map((e) => ({
                    id: e.id,
                    title:
                      e.eventType === "SUBMITTED"
                        ? "Application submitted"
                        : e.toStatus && isAdoptionStatus(e.toStatus)
                        ? ADOPTION_STATUS_LABEL[e.toStatus]
                        : e.note ?? e.eventType,
                    time: fmtDateTime(e.createdAt),
                    description: e.toStatus && e.note ? e.note : undefined,
                    actor: nameOf(e.actorId),
                    tone: e.toStatus === "REJECTED" ? "danger" : e.toStatus ? "brand" : "neutral",
                  }))}
                />
              </section>
              <section className="card p-5 sm:p-6">
                <h2 className="mb-2 text-xl font-semibold">Recent views</h2>
                <ul className="divide-y divide-line">
                  {views.map((v) => (
                    <li key={v.id} className="flex flex-wrap justify-between gap-x-4 gap-y-0.5 py-2.5 text-base">
                      <span className="text-foreground">{v.actorEmail}</span>
                      <span className="tabular text-muted">{fmtDateTime(v.occurredAt)}</span>
                    </li>
                  ))}
                </ul>
              </section>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
