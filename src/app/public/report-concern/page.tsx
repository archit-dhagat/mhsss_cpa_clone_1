import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, Flag, Info, Mail, Phone } from "lucide-react";
import { PublicFooter, PublicHeader } from "@/components/landing/PublicChrome";
import { SITE_CONTENT } from "@/components/brand/site-content";
import { getLicensedCentre } from "@/lib/search";

export const metadata: Metadata = { title: "Report a concern" };
export const dynamic = "force-dynamic";

/*
 * Placeholder. Online concern reporting is not built in this demonstration,
 * and the page says so. Agency contact details render only when the CPA has
 * supplied them in SITE_CONTENT; none are invented here.
 */
export default async function ReportConcernPage({ searchParams }: { searchParams: { centre?: string } }) {
  const centre = searchParams.centre ? await getLicensedCentre(searchParams.centre) : null;
  const phone = SITE_CONTENT.agencyPhone?.trim();
  const email = SITE_CONTENT.agencyEmail?.trim();

  return (
    <div className="relative flex min-h-dvh flex-col bg-background">
      <PublicHeader />
      <main id="main-content" className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
        <Link
          href={centre ? `/search/${centre.id}` : "/search"}
          className="-ml-2 inline-flex min-h-[3rem] items-center gap-1 rounded-md px-2 text-base font-medium text-brand-700 hover:underline"
        >
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          {centre ? centre.name : "Back to search"}
        </Link>

        <h1 className="mt-4 flex items-center gap-3 text-display-sm">
          <Flag className="h-8 w-8 shrink-0 text-brand-700" aria-hidden="true" />
          Report a concern
        </h1>

        <div
          role="note"
          className="mt-6 flex items-start gap-3 rounded-lg border border-info-200 bg-info-50 px-4 py-4 text-base text-info-700"
        >
          <Info className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <p>
            This is a demonstration. Online reporting is not available here, and nothing you enter is sent to the
            Childcare and Protection Agency.
          </p>
        </div>

        {(phone || email) && (
          <section aria-labelledby="contact-heading" className="card mt-6">
            <h2 id="contact-heading" className="card-header text-lg font-semibold">
              Contact the agency
            </h2>
            <div className="space-y-1 p-3 sm:p-4">
              {phone && (
                <a
                  href={`tel:${phone.replace(/\s/g, "")}`}
                  className="flex min-h-[3rem] items-center gap-3 rounded-md px-2 text-base hover:bg-ink-50"
                >
                  <Phone className="h-5 w-5 text-brand-700" aria-hidden="true" />
                  {phone}
                </a>
              )}
              {email && (
                <a
                  href={`mailto:${email}`}
                  className="flex min-h-[3rem] items-center gap-3 rounded-md px-2 text-base hover:bg-ink-50"
                >
                  <Mail className="h-5 w-5 text-brand-700" aria-hidden="true" />
                  {email}
                </a>
              )}
            </div>
          </section>
        )}

        <div className="mt-8">
          <Link href={centre ? `/search/${centre.id}` : "/search"} className="btn-primary h-12">
            {centre ? "Back to centre" : "Back to search"}
          </Link>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
