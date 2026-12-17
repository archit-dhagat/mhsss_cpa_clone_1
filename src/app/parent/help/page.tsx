import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  ClipboardCheck,
  HandCoins,
  HeartHandshake,
  Home as HomeIcon,
  MapPin,
  Search,
} from "lucide-react";
import { fmtMoney } from "@/lib/format";
import { telHref } from "@/lib/phone";
import { headOffice } from "@/components/brand/site-content";
import { ContactLines } from "@/components/landing/ContactLines";
import { getSubsidyTerms } from "@/lib/subsidy-server";

const ICON_TILE = "flex h-11 w-11 shrink-0 items-center justify-center rounded-full";
const LINK = "inline-flex min-h-[3rem] items-center gap-1 font-semibold text-brand-700 hover:underline";

// Every fact here comes from the portal's own data or details the CPA supplied.
export default async function ParentHelpPage() {
  const terms = await getSubsidyTerms();

  const services = [
    {
      title: "Childcare subsidy",
      fact: `${fmtMoney(terms.perChild)} per child · ${terms.months} months`,
      href: "/services/childcare-subsidy",
      icon: <HandCoins className="h-5 w-5" />,
      tone: "bg-gold-50 text-gold-700",
    },
    {
      title: "Adopt a child",
      fact: "Permanent. You become the child's legal parent.",
      href: "/services/adoption",
      icon: <HeartHandshake className="h-5 w-5" />,
      tone: "bg-brand-50 text-brand-700",
    },
    {
      title: "Foster a child",
      fact: "Temporary. Care for a child in your home.",
      href: "/services/foster-care",
      icon: <HomeIcon className="h-5 w-5" />,
      tone: "bg-gold-50 text-gold-700",
    },
  ];

  const hotlines = [
    { label: "Police", number: "911" },
    { label: "MHSSS hotline, 24 hours, free", number: "914" },
    { label: "CPA hotline", number: "227-0979" },
  ];

  const dayCare = [
    { href: "/search", label: "Find a licensed centre", icon: <Search className="h-5 w-5" /> },
    {
      href: "/childcare/safe-day-care",
      label: "What to look for in a safe day care",
      icon: <ClipboardCheck className="h-5 w-5" />,
    },
  ];

  return (
    <div className="space-y-8">
      <h1 className="text-display-sm">Help</h1>

      <section aria-labelledby="services-help" className="space-y-3">
        <h2 id="services-help" className="text-xl font-semibold">
          Eligibility, documents and how to apply
        </h2>
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {services.map((s) => (
            <li key={s.href} className="card card-body flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <span aria-hidden="true" className={`${ICON_TILE} ${s.tone}`}>
                  {s.icon}
                </span>
                <h3 className="text-lg font-semibold">{s.title}</h3>
              </div>
              <p className="tabular text-base text-muted [text-wrap:pretty]">{s.fact}</p>
              <Link href={s.href} className={`${LINK} mt-auto`}>
                Learn more <ArrowRight className="h-4 w-4" aria-hidden="true" />
                <span className="sr-only"> about {s.title.toLowerCase()}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section aria-labelledby="contact-help" className="card card-body flex flex-col gap-2">
          <h2 id="contact-help" className="text-xl font-semibold">
            Contact the CPA
          </h2>
          <ContactLines contact={headOffice()} />
          <Link href="/contact#regional-offices" className={`${LINK} mt-auto`}>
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
            {hotlines.map((h) => (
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
          <Link href="/public/report-concern" className="btn-accent mt-auto h-12 w-full sm:w-auto sm:self-start">
            Report a concern
          </Link>
        </section>
      </div>

      <section aria-labelledby="daycare-help" className="space-y-3">
        <h2 id="daycare-help" className="text-xl font-semibold">
          Choosing a day care
        </h2>
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {dayCare.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                className="card group flex min-h-[4rem] items-center gap-3 px-5 py-3 transition-colors hover:border-brand-300"
              >
                <span aria-hidden="true" className={`${ICON_TILE} bg-brand-50 text-brand-700`}>
                  {l.icon}
                </span>
                <span className="flex-1 font-semibold text-foreground">{l.label}</span>
                <ArrowRight
                  className="h-5 w-5 text-brand-700 transition-transform group-hover:translate-x-1 motion-reduce:transition-none"
                  aria-hidden="true"
                />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
