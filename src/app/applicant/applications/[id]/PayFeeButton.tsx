"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CreditCard } from "lucide-react";
import { fmtMoney } from "@/lib/format";

export function PayFeeButton({
  applicationId,
  amount,
}: {
  applicationId: string;
  amount: number;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function go() {
    setBusy(true);
    await fetch(`/api/applications/${applicationId}/pay`, { method: "POST" });
    setBusy(false);
    router.refresh();
  }

  return (
    <button type="button" onClick={go} disabled={busy} className="btn-primary">
      <CreditCard className="h-4 w-4" />
      {busy ? "Processing…" : `Pay license fee · ${fmtMoney(amount)}`}
    </button>
  );
}
