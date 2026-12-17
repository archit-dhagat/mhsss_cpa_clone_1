"use client";

import { Check, FileText, ListChecks } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

/**
 * "Eligibility criteria" button and pop-up for the childcare subsidy. Rules
 * come from SUBSIDY_RULES and the configured terms (both illustrative until
 * the CPA confirms them); documents match what the application form asks for.
 */
export function EligibilityDialog({
  amount,
  months,
  maxChildren,
  ageLimit,
}: {
  amount: string;
  months: number;
  maxChildren: number;
  ageLimit: number;
}) {
  const criteria = [
    "You are a working parent or guardian (employed or self-employed).",
    `Each child is under ${ageLimit} years old.`,
    "Each child attends, or will attend, a licensed day care centre.",
    `Up to ${maxChildren} children on one application.`,
  ];
  const documents = ["Your photo ID", "Proof of work", "A birth certificate for each child"];

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="secondary" size="lg" className="w-full sm:w-auto">
          <ListChecks aria-hidden="true" />
          Eligibility criteria
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">Who can apply</DialogTitle>
          <DialogDescription>
            {amount} per child for {months} months, paid to the centre you choose.
          </DialogDescription>
        </DialogHeader>

        <ul className="space-y-3">
          {criteria.map((c) => (
            <li key={c} className="flex items-start gap-3 text-base">
              <span aria-hidden="true" className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700">
                <Check className="h-4 w-4" />
              </span>
              {c}
            </li>
          ))}
        </ul>

        <h3 className="mt-6 text-base font-semibold">You will need</h3>
        <ul className="mt-3 space-y-2">
          {documents.map((d) => (
            <li key={d} className="flex items-center gap-3 text-base">
              <FileText className="h-5 w-5 shrink-0 text-muted" aria-hidden="true" />
              {d}
            </li>
          ))}
        </ul>

        <p className="mt-6 text-sm text-muted">Demonstration rules, to be confirmed by the CPA.</p>
      </DialogContent>
    </Dialog>
  );
}
