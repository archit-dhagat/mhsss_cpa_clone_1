import { Badge } from "@/components/ui/badge";
import {
  LICENCE_STATE_LABEL,
  LICENCE_STATE_TONE,
  expiryText,
  licenceState,
  type LicenceLike,
} from "@/lib/licence-status";

/** Licence validity pill, computed on read. Adds "expires in N days" for provisional licences. */
export function LicenceBadge({ licence, showExpiry = true }: { licence: LicenceLike; showExpiry?: boolean }) {
  const state = licenceState(licence);
  const label = LICENCE_STATE_LABEL[state];
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <Badge tone={LICENCE_STATE_TONE[state]} dot>
        {label}
      </Badge>
      {showExpiry && (state === "PROVISIONAL" || state === "EXPIRING" || state === "EXPIRED") && (
        <span className={state === "PROVISIONAL" ? "text-sm text-muted" : "text-sm font-medium text-danger-700"}>
          {expiryText(licence.expiresAt)}
        </span>
      )}
    </span>
  );
}
