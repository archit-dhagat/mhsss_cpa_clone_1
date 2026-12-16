"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Send } from "lucide-react";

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

  async function go() {
    setBusy(true);
    await fetch(`/api/applications/${applicationId}/submit`, { method: "POST" });
    setBusy(false);
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={go}
      disabled={disabled || busy}
      className="btn-accent flex-shrink-0"
      title={disabled ? "Upload all required documents first" : ""}
    >
      <Send className="h-4 w-4" />
      {busy ? "Submitting…" : label}
    </button>
  );
}
