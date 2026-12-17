import { MapPin, Phone } from "lucide-react";
import { OFFICE_NUMBERS_NOTE, regionOffices, type Office } from "@/components/brand/site-content";
import { telHref } from "@/lib/phone";

const NUMBER_LINK = "tabular whitespace-nowrap font-semibold text-foreground underline underline-offset-4 hover:no-underline";

/** One office: name, address, then each labelled line of numbers (tel: links), or the "no number" note. */
export function OfficeDetails({ office, headingLevel = "h3" }: { office: Office; headingLevel?: "h3" | "h4" }) {
  const Heading = headingLevel;
  return (
    <>
      <Heading className="text-base font-semibold leading-snug text-foreground">{office.name}</Heading>
      {office.address && (
        <p className="mt-0.5 flex items-start gap-1.5 text-base leading-snug text-muted">
          <MapPin className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="min-w-0">{office.address}</span>
        </p>
      )}
      {office.phones.length > 0 && (
        <ul className="mt-1.5 space-y-1">
          {office.phones.map((line) => (
            <li key={line.numbers.join()} className="flex items-start gap-1.5 text-base leading-snug">
              <Phone className="mt-1 h-4 w-4 shrink-0 text-brand-700" aria-hidden="true" />
              <span className="min-w-0">
                {line.label && <span className="text-muted">{line.label}: </span>}
                {line.numbers.map((n, i) => (
                  <span key={n}>
                    <a href={telHref(n)} className={NUMBER_LINK}>
                      {n}
                    </a>
                    {i < line.numbers.length - 1 && <span className="text-muted"> / </span>}
                  </span>
                ))}
                {line.ext && <span className="text-muted"> ({line.ext})</span>}
              </span>
            </li>
          ))}
        </ul>
      )}
      {office.phones.length === 0 && office.note && <p className="mt-1.5 text-base leading-snug text-muted">{office.note}</p>}
    </>
  );
}

/** "CPA offices in this region": a compact grid of office cards for one region (search results page). */
export function RegionOffices({
  regionId,
  regionNumber,
  className,
}: {
  regionId: string;
  regionNumber: number;
  className?: string;
}) {
  const offices = regionOffices(regionId);
  if (offices.length === 0) return null;
  return (
    <section aria-labelledby="region-offices-heading" className={className}>
      <h2 id="region-offices-heading" className="font-sans text-xl font-semibold leading-snug tracking-normal text-foreground">
        CPA offices in Region {regionNumber}
      </h2>
      <ul className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {offices.map((office) => (
          <li key={office.name} className="h-full rounded-xl border border-line bg-surface p-5 shadow-xs">
            <OfficeDetails office={office} />
          </li>
        ))}
      </ul>
      <p className="mt-3 text-sm text-muted">{OFFICE_NUMBERS_NOTE}</p>
    </section>
  );
}
