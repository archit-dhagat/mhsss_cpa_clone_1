"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Demo only: records the licence fee as paid. No money moves. */
export function MarkPaidButton({ applicationId }: { applicationId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function go() {
    setBusy(true);
    setErr(null);
    const res = await fetch(`/api/applications/${applicationId}/pay`, { method: "POST" }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    setBusy(false);
    if (!res?.ok) {
      setErr(typeof data?.error === "string" ? data.error : "Payment was not recorded. Try again.");
      return;
    }
    router.refresh();
  }

  return (
    <div className="flex w-full flex-col gap-2 sm:w-auto">
      <Button onClick={go} loading={busy} className="w-full sm:w-auto" data-testid="mark-paid">
        <CheckCircle2 aria-hidden="true" />
        Mark as paid (demo)
      </Button>
      {err && (
        <p role="alert" className="text-[0.9375rem] font-medium text-danger-700">
          {err}
        </p>
      )}
    </div>
  );
}
