"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { fmtMoney } from "@/lib/format";

/** Demo payment: marks the (illustrative) licence fee as paid; no money moves. */
export function PayFeeButton({ applicationId, amount }: { applicationId: string; amount: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(false);

  async function go() {
    setBusy(true);
    setErr(false);
    const res = await fetch(`/api/applications/${applicationId}/pay`, { method: "POST" }).catch(() => null);
    setBusy(false);
    if (!res?.ok) {
      setErr(true);
      return;
    }
    router.refresh();
  }

  return (
    <div className="flex w-full flex-col gap-2 sm:w-auto">
      <Button onClick={go} loading={busy} className="w-full sm:w-auto">
        <CreditCard aria-hidden="true" />
        Pay {fmtMoney(amount)}
      </Button>
      {err && (
        <p role="alert" className="text-[0.9375rem] font-medium text-danger-700">
          Payment did not go through. Try again.
        </p>
      )}
    </div>
  );
}
