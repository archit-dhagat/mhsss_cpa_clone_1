import Link from "next/link";
import { AlertTriangle, MapPin } from "lucide-react";
import { telHref } from "@/lib/phone";
import { headOffice } from "@/components/brand/site-content";
import { ContactLines } from "@/components/landing/ContactLines";

const LINK = "inline-flex min-h-[3rem] items-center gap-1 font-semibold text-brand-700 hover:underline";

const HOTLINES = [
  { label: "Police", number: "911" },
  { label: "MHSSS 24-hour hotline", number: "914" },
  { label: "CPA hotline", number: "227-0979" },
];

/** "Contact the CPA" and "Is a child in danger?" cards, shared by the portal Help pages. */
export function HelpContact() {
  return (
    <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-3">
      <section aria-labelledby="contact-help" className="card card-body flex flex-col gap-2 lg:col-span-2">
        <h2 id="contact-help" className="text-xl font-semibold">
          Contact the CPA
        </h2>
        <div className="max-w-lg">
          <ContactLines contact={headOffice()} />
        </div>
        <Link href="/contact#regional-offices" className={LINK}>
          <MapPin className="h-4 w-4" aria-hidden="true" /> Regional offices
        </Link>
      </section>

      <section
        aria-labelledby="danger-help"
        className="card card-body flex flex-col gap-3 border-danger-200 bg-danger-50/60"
      >
        <h2 id="danger-help" className="flex items-center gap-2 text-xl font-semibold">
          <AlertTriangle className="h-5 w-5 text-danger-700" aria-hidden="true" />
          Is a child in danger?
        </h2>
        <ul className="divide-y divide-line">
          {HOTLINES.map((h) => (
            <li key={h.number} className="flex min-h-[3rem] items-center justify-between gap-4 py-2">
              <span className="text-base text-muted">{h.label}</span>
              <a
                href={telHref(h.number)}
                className="tabular text-xl font-semibold text-foreground underline underline-offset-4 hover:no-underline"
              >
                {h.number}
              </a>
            </li>
          ))}
        </ul>
        <Link href="/public/report-concern" className="btn-accent mt-1 h-12 w-full">
          Report a concern
        </Link>
      </section>
    </div>
  );
}
