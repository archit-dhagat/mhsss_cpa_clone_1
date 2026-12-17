import type { Metadata } from "next";
import Link from "next/link";
import { FilePlus, HeartHandshake } from "lucide-react";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";
import {
  ADOPTION_STATUS_LABEL,
  isAdoptionStatus,
  stageIndex,
  stagesFor,
  TYPE_LABEL,
  type AdoptionType,
} from "@/lib/adoption-statuses";
import { regionLabel } from "@/lib/guyana";
import { fmtDate } from "@/lib/format";
import { StageTracker } from "@/components/ui/stage-tracker";
import { EmptyState } from "@/components/ui/empty-state";
import { CaseStatusBadge } from "@/app/regulator/adoption/_ui";
import { getDraftSummary } from "@/lib/drafts-server";
import { DraftCard } from "@/components/drafts/DraftCard";

export const metadata: Metadata = { title: "My adoption and foster applications" };
export const dynamic = "force-dynamic";

// The signed-in parent's own applications only. Staff notes, the home
// study and Board reasons are never shown here.
export default async function AdoptionTrackPage() {
  const session = await getSession();
  if (!session || session.role !== "PARENT") return null; // FamilyGate shows the sign-in prompt

  const apps = await prisma.adoptionApplication.findMany({
    where: { applicantUserId: session.userId },
    orderBy: { submittedAt: "desc" },
    select: {
      id: true,
      reference: true,
      type: true,
      status: true,
      regionId: true,
      submittedAt: true,
      updatedAt: true,
      children: { select: { firstName: true }, orderBy: { position: "asc" } },
      courtOrders: { select: { id: true } },
    },
  });

  const draft = await getDraftSummary(session.userId, "ADOPTION");

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <h1 className="text-display-sm">My applications</h1>
        {apps.length > 0 && !draft && (
          <Link href="/adoption/apply" className="btn-primary w-full sm:w-auto">
            <FilePlus className="h-5 w-5" aria-hidden="true" />
            New application
          </Link>
        )}
      </div>

      {draft && <DraftCard draft={draft} />}

      {apps.length === 0 ? (
        !draft && <EmptyState
          icon={<HeartHandshake />}
          title="No applications yet"
          action={
            <Link href="/adoption/apply" className="btn-primary">
              <FilePlus className="h-5 w-5" aria-hidden="true" />
              Apply to adopt or foster
            </Link>
          }
        />
      ) : (
        <ul className="space-y-4">
          {apps.map((a) => {
            const status = isAdoptionStatus(a.status) ? a.status : "SUBMITTED";
            const failed = status === "REJECTED" || (status === "CLOSED" && a.courtOrders.length === 0);
            return (
              <li key={a.id} className="card">
                <div className="flex flex-col gap-2 border-b border-line px-5 py-4 sm:px-6">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-semibold text-foreground">{TYPE_LABEL[a.type as AdoptionType] ?? a.type}</h2>
                    <CaseStatusBadge status={a.status} />
                  </div>
                  <p className="flex flex-col gap-y-0.5 text-base text-muted sm:flex-row sm:flex-wrap sm:gap-x-2">
                    <span className="font-mono">
                      <span className="sr-only">Case number </span>
                      {a.reference}
                    </span>
                    <span aria-hidden="true" className="hidden sm:inline">·</span>
                    <span>{regionLabel(a.regionId)}</span>
                    <span aria-hidden="true" className="hidden sm:inline">·</span>
                    <span>Sent {fmtDate(a.submittedAt)}</span>
                  </p>
                  {a.children.length > 0 && (
                    <p className="text-base text-foreground">{a.children.map((k) => k.firstName).join(", ")}</p>
                  )}
                </div>
                <div className="px-5 py-5 sm:px-6">
                  <StageTracker
                    stages={stagesFor(a.type).map((s) => ({ id: s.id, label: s.label }))}
                    currentIndex={stageIndex(a.type, status)}
                    failed={failed}
                    failedLabel={ADOPTION_STATUS_LABEL[status]}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
