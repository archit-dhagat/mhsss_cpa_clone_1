import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { ChevronLeft } from "lucide-react";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";
import { getLicenceFee } from "@/lib/config";
import { feePaidOn, feeState } from "@/lib/licensing";
import { fmtDate, fmtMoney } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { InfoTip } from "@/components/ui/InfoTip";
import { MarkPaidButton } from "./MarkPaidButton";

export const dynamic = "force-dynamic";

// Demonstration of the licence fee step. No payment is taken: "Mark as paid
// (demo)" records the fee as paid. The live system would hand off to the
// target payment providers named on the page.
export default async function PayLicenceFee({ params }: { params: { id: string } }) {
  const session = (await getSession())!;
  const app = await prisma.application.findFirst({
    where: { id: params.id, applicantId: session.userId },
    include: {
      license: true,
      inspections: { where: { completedAt: { not: null } }, orderBy: { completedAt: "desc" }, take: 1, select: { outcome: true } },
    },
  });
  if (!app) notFound();

  const state = feeState({ ...app, latestOutcome: app.inspections[0]?.outcome ?? null });
  const paidOn = feePaidOn(app);
  const amount = app.license?.feeAmount ?? app.feeAmount ?? (await getLicenceFee(app.licenseType));

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Link
        href={`/applicant/applications/${app.id}`}
        className="-ml-2 inline-flex min-h-[3rem] items-center gap-1 rounded-md px-2 text-base font-medium text-brand-700 hover:underline"
      >
        <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        Application
      </Link>

      <h1 className="text-display-sm">Licence fee</h1>

      <section aria-labelledby="fee-heading" className="card">
        <h2 id="fee-heading" className="sr-only">
          Fee details
        </h2>
        <dl className="grid grid-cols-1 gap-x-8 gap-y-4 p-5 sm:grid-cols-2 sm:p-6">
          <div className="min-w-0">
            <dt className="text-sm font-medium text-muted">Case number</dt>
            <dd className="mt-0.5 font-mono text-base font-medium text-foreground">{app.caseNumber ?? "—"}</dd>
          </div>
          <div className="min-w-0">
            <dt className="text-sm font-medium text-muted">Centre</dt>
            <dd className="mt-0.5 break-words text-base font-medium text-foreground">{app.centerName}</dd>
          </div>
          <div className="min-w-0">
            <dt className="flex items-center gap-1 text-sm font-medium text-muted">
              Amount
              <InfoTip label="About: Amount">Demo amount. The real fee is set by the CPA.</InfoTip>
            </dt>
            <dd className="tabular mt-0.5 text-xl font-semibold text-foreground" data-testid="fee-amount">
              {fmtMoney(amount)}
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="text-sm font-medium text-muted">Status</dt>
            <dd className="mt-1" data-testid="fee-status">
              {state === "PAID" ? (
                <Badge tone="success" dot>
                  Paid on {fmtDate(paidOn)}
                </Badge>
              ) : state === "DUE" ? (
                <Badge tone="warn" dot>
                  Due
                </Badge>
              ) : state === "NOT_DUE" ? (
                <span className="text-base text-muted">Not due</span>
              ) : (
                <span className="text-base text-muted">Payable after the assessment</span>
              )}
            </dd>
          </div>
        </dl>

        <div className="border-t border-line px-5 py-5 sm:px-6">
          <h3 className="flex items-center gap-1 text-base font-semibold text-foreground">
            Target payment integration
            <InfoTip label="About: Target payment integration">
              In the live system, licence fees will be collected through MMG or PayOS. This demo does not take payment.
            </InfoTip>
          </h3>
          <ul className="mt-3 flex flex-wrap items-center gap-3" aria-label="Payment providers">
            <li>
              <Image
                src="/images/payments/mmg.png"
                alt="MMG"
                width={56}
                height={56}
                className="h-14 w-14 rounded-lg border border-line"
              />
            </li>
            <li className="inline-flex h-14 items-center rounded-lg border border-line bg-surface px-4 text-lg font-semibold tracking-tight text-foreground">
              PayOS
            </li>
          </ul>
        </div>

        {state === "DUE" && (
          <div className="card-footer">
            <MarkPaidButton applicationId={app.id} />
          </div>
        )}
      </section>
    </div>
  );
}
