import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import {
  Award,
  CalendarCheck,
  ChevronLeft,
  ClipboardCheck,
  Flag,
  Mail,
  MapPin,
  Phone,
  ScrollText,
  Users,
} from "lucide-react";
import { PublicFooter, PublicHeader } from "@/components/landing/PublicChrome";
import { Badge } from "@/components/ui/badge";
import { fmtDate } from "@/lib/format";
import { OUTCOME_TONE, outcomeLabel, type AssessmentOutcome } from "@/lib/standards";
import { getLicensedCentre } from "@/lib/search";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const c = await getLicensedCentre(params.id);
  return { title: c ? c.name : "Centre not found" };
}

export default async function CentreDetailPage({ params }: { params: { id: string } }) {
  const c = await getLicensedCentre(params.id);
  if (!c) notFound();

  const outcomeTone = OUTCOME_TONE[c.lastAssessment?.outcome as AssessmentOutcome] ?? "neutral";
  const statusText = c.standing
    ? `${c.standing.label}${c.standing.underAppeal ? " (under appeal)" : ""}`
    : c.licence?.provisional
    ? "Provisional"
    : "Licensed";

  return (
    <div className="relative flex min-h-dvh flex-col bg-background">
      <PublicHeader />

      <main id="main-content" className="flex flex-1 flex-col">
        <div className="border-b border-brand-100 bg-brand-50">
          <div className="mx-auto w-full max-w-page px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
            <Link
              href="/search"
              className="-ml-2 inline-flex min-h-[3rem] items-center gap-1 rounded-md px-2 text-base font-medium text-brand-700 hover:underline"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              Back to search
            </Link>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Badge tone="brand" className="bg-surface">{c.licenceTypeLabel}</Badge>
              {c.standing ? (
                <Badge tone={c.standing.tone} dot className="bg-surface">
                  {c.standing.label}
                </Badge>
              ) : c.licence?.provisional ? (
                <Badge tone="warn" dot className="bg-surface">
                  Provisional licence
                </Badge>
              ) : (
                <Badge tone="success" dot className="bg-surface">
                  Licensed
                </Badge>
              )}
              {c.centreOfExcellence && (
                <Badge tone="gold" className="bg-surface">
                  <Award className="h-4 w-4" aria-hidden="true" />
                  Centre of Excellence
                </Badge>
              )}
            </div>
            <h1 className="mt-3 text-display-sm">{c.name}</h1>
            <p className="mt-2 flex items-start gap-2 text-lg text-ink-700">
              <MapPin className="mt-1.5 h-5 w-5 shrink-0 text-muted" aria-hidden="true" />
              <span>
                {c.addressLine1}, {c.city}
                {c.regionNumber != null && (
                  <>
                    <span aria-hidden="true"> · </span>Region {c.regionNumber}, {c.regionName}
                  </>
                )}
              </span>
            </p>
          </div>
        </div>

        <div className="mx-auto grid w-full max-w-page grid-cols-1 gap-6 px-4 py-8 sm:px-6 lg:grid-cols-3 lg:px-8 lg:py-10">
          <div className="min-w-0 space-y-6 lg:col-span-2">
            <section aria-labelledby="licence-heading" className="card">
              <h2 id="licence-heading" className="card-header flex items-center gap-2 text-lg font-semibold">
                <ScrollText className="h-5 w-5 text-brand-700" aria-hidden="true" />
                Licence
              </h2>
              <dl className="grid grid-cols-1 gap-x-8 gap-y-4 p-5 sm:grid-cols-2 sm:p-6">
                <Item label="Licence number" value={<span className="font-mono">{c.licence?.number ?? "—"}</span>} />
                <Item label="Status" value={statusText} />
                <Item label="Issued" value={fmtDate(c.licence?.issuedAt)} />
                <Item label="Expires" value={fmtDate(c.licence?.expiresAt)} />
                <Item
                  label="Capacity"
                  value={
                    <span className="inline-flex items-center gap-2">
                      <Users className="h-4 w-4 text-muted" aria-hidden="true" />
                      {c.capacity} children
                    </span>
                  }
                />
                <Item label="Ages" value={c.ages || "—"} />
              </dl>
            </section>

            <section aria-labelledby="assessment-heading" className="card">
              <h2 id="assessment-heading" className="card-header flex items-center gap-2 text-lg font-semibold">
                <ClipboardCheck className="h-5 w-5 text-brand-700" aria-hidden="true" />
                Latest assessment
              </h2>
              <div className="p-5 sm:p-6">
                {c.lastAssessment ? (
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="inline-flex items-center gap-2 text-base text-foreground">
                      <CalendarCheck className="h-5 w-5 text-muted" aria-hidden="true" />
                      {fmtDate(c.lastAssessment.completedAt)}
                    </span>
                    <Badge tone={outcomeTone} dot>
                      {outcomeLabel(c.lastAssessment.outcome)}
                    </Badge>
                  </div>
                ) : (
                  <p className="text-base text-muted">No assessment on record.</p>
                )}
              </div>
            </section>
          </div>

          <aside className="min-w-0 space-y-6">
            <section aria-labelledby="contact-heading" className="card">
              <h2 id="contact-heading" className="card-header text-lg font-semibold">
                Contact
              </h2>
              <div className="space-y-1 p-3 sm:p-4">
                {c.phone && (
                  <a
                    href={`tel:${c.phone.replace(/\s/g, "")}`}
                    className="flex min-h-[3rem] items-center gap-3 rounded-md px-2 text-base text-foreground hover:bg-ink-50"
                  >
                    <Phone className="h-5 w-5 shrink-0 text-brand-700" aria-hidden="true" />
                    {c.phone}
                  </a>
                )}
                {c.email && (
                  <a
                    href={`mailto:${c.email}`}
                    className="flex min-h-[3rem] min-w-0 items-center gap-3 rounded-md px-2 text-base text-foreground hover:bg-ink-50"
                  >
                    <Mail className="h-5 w-5 shrink-0 text-brand-700" aria-hidden="true" />
                    <span className="min-w-0 truncate">{c.email}</span>
                  </a>
                )}
                {!c.phone && !c.email && <p className="px-2 py-3 text-base text-muted">Not provided</p>}
              </div>
            </section>

            <Link
              href={`/public/report-concern?centre=${encodeURIComponent(c.id)}`}
              className="btn-outline h-12 w-full"
            >
              <Flag className="h-5 w-5" aria-hidden="true" />
              Report a concern
            </Link>
          </aside>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}

function Item({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-sm font-medium text-muted">{label}</dt>
      <dd className="mt-0.5 text-base font-medium text-foreground">{value}</dd>
    </div>
  );
}
