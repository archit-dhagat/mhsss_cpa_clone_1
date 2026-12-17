import Link from "next/link";
import { ArrowRight, HandCoins, Search } from "lucide-react";
import { fmtMoney } from "@/lib/format";
import { Card, CardContent } from "@/components/ui/card";
import { AcceptedTip, InfoTip } from "@/components/ui/InfoTip";
import { SUBSIDY_DOC_ACCEPTED, SUBSIDY_DOC_LABEL, type SubsidyDocKind } from "@/lib/subsidy";
import { getSubsidyTerms } from "@/lib/subsidy-server";

// Facts only: what the portal itself does. Contact details and legal process
// are not shown until the agency supplies them.
export default async function ParentHelpPage() {
  const terms = await getSubsidyTerms();
  return (
    <div className="space-y-6">
      <h1 className="text-display-sm">Help</h1>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card>
          <CardContent className="space-y-3">
            <h2 className="flex items-center gap-2 text-xl font-semibold">
              <HandCoins className="h-5 w-5 text-gold-700" aria-hidden="true" /> Childcare subsidy
            </h2>
            <p className="tabular text-lg">
              {fmtMoney(terms.perChild)} per child · {terms.months} months
            </p>
            <Link
              href="/parent/subsidy/apply"
              className="inline-flex min-h-[3rem] items-center gap-1 font-medium text-brand-700 hover:underline"
            >
              Apply <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-3">
            <h2 className="flex items-center gap-1 text-xl font-semibold">
              What to have ready
              <InfoTip label="About the documents">
                A photo or scan of each. This demo stores the file name only.
              </InfoTip>
            </h2>
            <ul className="list-disc space-y-1 pl-5 text-lg">
              {(Object.keys(SUBSIDY_DOC_LABEL) as SubsidyDocKind[]).map((k) => (
                <li key={k}>
                  <span className="inline-flex items-center gap-0.5 align-middle">
                    {SUBSIDY_DOC_LABEL[k]}
                    <AcceptedTip name={SUBSIDY_DOC_LABEL[k]} accepted={SUBSIDY_DOC_ACCEPTED[k]} className="-my-1" />
                  </span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardContent>
            <Link
              href="/search"
              className="inline-flex min-h-[3rem] items-center gap-2 text-lg font-medium text-brand-700 hover:underline"
            >
              <Search className="h-5 w-5" aria-hidden="true" /> Find a licensed centre
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
