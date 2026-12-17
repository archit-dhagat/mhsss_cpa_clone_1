import { fmtDate, fmtMoney } from "@/lib/format";
import { regionLabel } from "@/lib/guyana";
import { SUBSIDY_NAME } from "@/lib/subsidy";
import { PrintButton } from "./PrintButton";

export interface AwardLetterData {
  caseNumber: string;
  decidedAt: Date | null;
  parentName: string;
  children: { firstName: string; lastName: string; dateOfBirth: Date }[];
  centre: { name: string; addressLine1: string; city: string; regionId: string; licenceNumber: string | null } | null;
  perChild: number;
  total: number;
  periodStart: Date | null;
  periodEnd: Date | null;
  decidedByName: string | null;
}

/**
 * Printable award letter. No signatures, seals or official names are shown:
 * the letter is a system record of the decision. Payment arrangements are not
 * stated because the payee is not confirmed.
 */
export function AwardLetter({ data }: { data: AwardLetterData }) {
  return (
    <div className="space-y-5">
      {/* Print only the letter, not the portal chrome. */}
      <style>{`
        @media print {
          body * { visibility: hidden !important; }
          #award-letter, #award-letter * { visibility: visible !important; }
          #award-letter { position: absolute; inset: 0 auto auto 0; width: 100%; box-shadow: none !important; border: 0 !important; }
          @page { margin: 18mm; }
        }
      `}</style>

      <div className="flex justify-end print:hidden">
        <PrintButton />
      </div>

      <article id="award-letter" className="card mx-auto max-w-3xl bg-surface p-6 sm:p-10">
        <header className="border-b border-line pb-5">
          <div className="flag-rule mb-5 w-24 rounded-full" aria-hidden="true" />
          <p className="text-[0.9375rem] font-medium text-muted">
            Ministry of Human Services and Social Security
          </p>
          <p className="text-lg font-semibold text-foreground">Childcare and Protection Agency</p>
          <h1 className="mt-5 text-2xl font-semibold text-foreground sm:text-3xl">{SUBSIDY_NAME}: award</h1>
          <dl className="mt-4 grid grid-cols-1 gap-x-8 gap-y-2 text-base sm:grid-cols-2">
            <Row label="Case number">{data.caseNumber}</Row>
            <Row label="Date">{fmtDate(data.decidedAt)}</Row>
            <Row label="Parent or guardian">{data.parentName}</Row>
          </dl>
        </header>

        <section className="border-b border-line py-5">
          <h2 className="text-lg font-semibold">Award</h2>
          <dl className="mt-3 grid grid-cols-1 gap-x-8 gap-y-2 text-base sm:grid-cols-2">
            <Row label="Per child">{fmtMoney(data.perChild)}</Row>
            <Row label="Children">{data.children.length}</Row>
            <Row label="Total">
              <span className="tabular text-xl font-semibold">{fmtMoney(data.total)}</span>
            </Row>
            <Row label="Period">
              {fmtDate(data.periodStart)} to {fmtDate(data.periodEnd)}
            </Row>
          </dl>
        </section>

        <section className="border-b border-line py-5">
          <h2 className="text-lg font-semibold">Children</h2>
          <ul className="mt-3 space-y-1.5 text-base">
            {data.children.map((c, i) => (
              <li key={i} className="flex flex-wrap justify-between gap-x-4">
                <span className="font-medium">
                  {c.firstName} {c.lastName}
                </span>
                <span className="text-muted">Born {fmtDate(c.dateOfBirth)}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="py-5">
          <h2 className="text-lg font-semibold">Childcare centre</h2>
          {data.centre ? (
            <div className="mt-3 text-base">
              <p className="font-medium">{data.centre.name}</p>
              <p className="text-ink-700">
                {data.centre.addressLine1}, {data.centre.city}
              </p>
              <p className="text-ink-700">{regionLabel(data.centre.regionId)}</p>
              {data.centre.licenceNumber && <p className="tabular text-muted">Licence {data.centre.licenceNumber}</p>}
            </div>
          ) : (
            <p className="mt-3 text-muted">—</p>
          )}
        </section>

        <footer className="border-t border-line pt-4 text-[0.9375rem] text-muted">
          {data.decidedByName && <p>Decision recorded by {data.decidedByName}, CPA licensing officer.</p>}
          <p>Demonstration record. Not an official document.</p>
        </footer>
      </article>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 sm:block">
      <dt className="text-muted">{label}</dt>
      <dd className="font-medium text-foreground">{children}</dd>
    </div>
  );
}
