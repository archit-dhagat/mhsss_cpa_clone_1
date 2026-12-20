"use client";

import { BadgeCheck } from "lucide-react";
import { ConfirmAction, postJson } from "@/components/staff/ConfirmAction";

export function VerifyButton({ recordId, staffName, courseTitle }: { recordId: string; staffName: string; courseTitle: string }) {
  return (
    <ConfirmAction
      label="Verify"
      size="sm"
      icon={<BadgeCheck aria-hidden="true" />}
      title="Verify certificate"
      description={`${staffName} · ${courseTitle}`}
      confirmLabel="Verify"
      successMessage="Certificate verified"
      onConfirm={() => postJson(`/api/training/records/${encodeURIComponent(recordId)}/verify`)}
      testId={`verify-${recordId}`}
    />
  );
}
