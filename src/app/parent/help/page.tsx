import Link from "next/link";
import { ArrowRight, HandCoins, Search } from "lucide-react";
import { fmtMoney } from "@/lib/format";
import { Card, CardContent } from "@/components/ui/card";
import { InfoTip } from "@/components/ui/InfoTip";
import { SUBSIDY_AMOUNT_PER_CHILD_GYD, SUBSIDY_DOC_LABEL, SUBSIDY_PERIOD_MONTHS } from "@/lib/subsidy";

// Facts only: what the portal itself does. Contact details and legal process
// are not shown until the agency supplies them.
export default function ParentHelpPage() {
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
              {fmtMoney(SUBSIDY_AMOUNT_PER_CHILD_GYD)} per child · {SUBSIDY_PERIOD_MONTHS} months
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
              {Object.values(SUBSIDY_DOC_LABEL).map((l) => (
                <li key={l}>{l}</li>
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
