"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";

export function SubmitButton({
  applicationId,
  disabled,
  label = "Submit application",
}: {
  applicationId: string;
  disabled?: boolean;
  label?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(false);

  async function go() {
    setBusy(true);
    setErr(false);
    const res = await fetch(`/api/applications/${applicationId}/submit`, { method: "POST" }).catch(() => null);
    setBusy(false);
    if (!res?.ok) {
      setErr(true);
      return;
    }
    router.refresh();
  }

  return (
    <div className="flex w-full shrink-0 flex-col gap-2 sm:w-auto">
      <Button onClick={go} loading={busy} disabled={disabled} className="w-full sm:w-auto">
        <Send aria-hidden="true" />
        {label}
      </Button>
      {err && (
        <p role="alert" className="text-[0.9375rem] font-medium text-danger-700">
          Could not submit. Try again.
        </p>
      )}
    </div>
  );
}
