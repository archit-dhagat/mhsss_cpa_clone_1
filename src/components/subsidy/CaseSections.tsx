import { Baby, Building2, FileText, Paperclip, UserRound } from "lucide-react";
import { fmtDate } from "@/lib/format";
import { regionLabel } from "@/lib/guyana";
import { ViewDocumentButton } from "@/components/ui/ViewDocumentButton";
import { ageLabel, isDocKind, SUBSIDY_DOC_ACCEPTED, SUBSIDY_DOC_LABEL } from "@/lib/subsidy";
import { AcceptedTip, TipLabel } from "@/components/ui/InfoTip";
import type { ScopedCase } from "@/lib/subsidy-server";
import { Card, CardContent } from "@/components/ui/card";

function Section({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <Card>
      <CardContent className="space-y-3">
        <h2 className="flex items-center gap-2 text-lg font-semibold [&>svg]:h-5 [&>svg]:w-5 [&>svg]:text-brand-700">
          {icon}
          {title}
        </h2>
        {children}
      </CardContent>
    </Card>
  );
}

export function CentreSection({ c }: { c: ScopedCase }) {
  const f = c.chosenFacility;
  return (
    <Section icon={<Building2 aria-hidden="true" />} title="Chosen centre">
      {f ? (
        <div className="space-y-0.5 text-base">
          <p className="text-lg font-semibold text-foreground">{f.name}</p>
          <p className="text-ink-700">
            {f.addressLine1}, {f.city}
          </p>
          <p className="text-ink-700">{regionLabel(f.regionId)}</p>
          <p className="tabular text-muted">{f.licenses[0] ? `Licence ${f.licenses[0].licenseNumber}` : "No active licence"}</p>
        </div>
      ) : (
        <p className="text-muted">—</p>
      )}
    </Section>
  );
}

export function ParentSection({ c, showEmail }: { c: ScopedCase; showEmail?: boolean }) {
  return (
    <Section icon={<UserRound aria-hidden="true" />} title="Parent and work">
      <dl className="grid grid-cols-1 gap-3 text-base sm:grid-cols-2">
        <Item label="Name">{c.applicant.name}</Item>
        <Item label="Phone">{c.parentPhone ?? "—"}</Item>
        {showEmail && <Item label="Email">{c.applicant.email}</Item>}
        <Item label="Employer">{c.employerName ?? "—"}</Item>
        <Item label="Job">{c.jobTitle ?? "—"}</Item>
        <Item label="Hours per week">{c.activityHoursPerWeek || "—"}</Item>
      </dl>
    </Section>
  );
}

export function ChildrenSection({ c }: { c: ScopedCase }) {
  const at = c.submittedAt ?? new Date();
  return (
    <Section icon={<Baby aria-hidden="true" />} title={`Children (${c.children.length})`}>
      <ul className="divide-y divide-line">
        {c.children.map((ch) => (
          <li key={ch.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 py-2.5 first:pt-0 last:pb-0">
            <span className="text-base font-medium text-foreground">
              {ch.firstName} {ch.lastName}
            </span>
            <span className="text-[0.9375rem] text-ink-700">
              {fmtDate(ch.dateOfBirth)} · {ageLabel(ch.dateOfBirth, at)}
            </span>
          </li>
        ))}
      </ul>
    </Section>
  );
}

export function DocumentsSection({ c }: { c: ScopedCase }) {
  const childName = new Map(c.children.map((ch) => [ch.id, ch.firstName]));
  const order = (k: string) => ["PARENT_ID", "PROOF_OF_WORK", "BIRTH_CERTIFICATE"].indexOf(k);
  const docs = [...c.documents].sort((a, b) => order(a.kind) - order(b.kind));
  return (
    <Section icon={<FileText aria-hidden="true" />} title="Proof">
      {c.documents.length === 0 ? (
        <p className="text-muted">—</p>
      ) : (
        <ul className="divide-y divide-line">
          {docs.map((d) => (
            <li key={d.id} className="flex min-w-0 flex-col gap-0.5 py-2.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
              <span className="min-w-0 text-base font-medium text-foreground">
                <TipLabel
                  text={`${isDocKind(d.kind) ? SUBSIDY_DOC_LABEL[d.kind] : d.kind}${
                    d.childId && childName.get(d.childId) ? `: ${childName.get(d.childId)}` : ""
                  }`}
                  tip={
                    isDocKind(d.kind) && (
                      <AcceptedTip name={SUBSIDY_DOC_LABEL[d.kind]} accepted={SUBSIDY_DOC_ACCEPTED[d.kind]} className="-my-1 ml-0.5" />
                    )
                  }
                />
              </span>
              <span className="flex min-w-0 items-center gap-3">
                <span className="flex min-w-0 items-center gap-1.5 text-[0.9375rem] text-ink-700">
                  <Paperclip className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{d.fileName}</span>
                </span>
                <ViewDocumentButton name={d.fileName} />
              </span>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}

function Item({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-[0.9375rem] text-muted">{label}</dt>
      <dd className="break-words font-medium text-foreground">{children}</dd>
    </div>
  );
}
