import { notFound } from "next/navigation";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { prisma } from "@/lib/db";
import { fmtDate } from "@/lib/format";
import { humanStatus } from "@/lib/statuses";
import { Badge } from "@/components/ui/badge";
import { StageTracker } from "@/components/ui/stage-tracker";
import { Timeline } from "@/components/Timeline";
import { CLEARANCE_LABEL, CLEARANCE_TONE, PERSON_TYPE, clearanceStage, clearanceNote } from "../clearance";

export const dynamic = "force-dynamic";

const STAGES = [
  { id: "REQUESTED", label: "Requested" },
  { id: "WITH_POLICE", label: "With the police" },
  { id: "RESULT", label: "Result" },
];

export default async function PoliceClearanceDetail({ params }: { params: { id: string } }) {
  const c = await prisma.backgroundCheck.findUnique({
    where: { id: params.id },
    include: { subject: { select: { name: true, email: true } }, events: { orderBy: { createdAt: "desc" } } },
  });
  if (!c) notFound();

  const st = clearanceStage(c.status);
  const idx = st === "REQUESTED" ? 0 : st === "WITH_POLICE" ? 1 : 2;

  return (
    <div className="space-y-6">
      <Link
        href="/regulator/background-checks"
        className="inline-flex min-h-[3rem] items-center gap-1 text-base font-medium text-brand-700 hover:underline"
      >
        <ChevronLeft className="h-5 w-5" aria-hidden="true" /> Police clearances
      </Link>

      <header className="card">
        <div className="card-body space-y-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h1 className="text-2xl font-semibold sm:text-3xl">{c.subject.name}</h1>
              <p className="mt-1 text-base text-muted">{PERSON_TYPE[c.applicantType] ?? humanStatus(c.applicantType)}</p>
            </div>
            <Badge tone={CLEARANCE_TONE[st]} dot>
              {CLEARANCE_LABEL[st]}
            </Badge>
          </div>
          <StageTracker stages={STAGES} currentIndex={idx} />
          <dl className="grid gap-4 sm:grid-cols-3">
            <Fact label="Requested" value={fmtDate(c.appliedAt)} />
            <Fact label="Result" value={fmtDate(c.decidedAt)} />
            <Fact label="Valid until" value={fmtDate(c.expiresAt)} />
          </dl>
          {st === "NOT_CLEARED" && c.reasonText && (
            <p className="rounded-md border border-danger-200 bg-danger-50 px-4 py-3 text-base text-danger-700">{c.reasonText}</p>
          )}
        </div>
      </header>

      <section className="card overflow-hidden" aria-label="Activity">
        <div className="border-b border-line px-5 py-4 sm:px-6">
          <h2 className="text-lg font-semibold">Activity</h2>
        </div>
        <div className="px-5 py-5 sm:px-6">
          <Timeline
            events={c.events.map((e) => ({
              id: e.id,
              eventType: e.eventType,
              note: clearanceNote(e.note),
              createdAt: e.createdAt,
            }))}
          />
        </div>
      </section>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-0.5 text-base text-foreground">{value}</dd>
    </div>
  );
}
