import { Badge } from "@/components/ui/badge";
import {
  LICENCE_STATE_LABEL,
  LICENCE_STATE_TONE,
  expiryText,
  licenceStandingFor,
  licenceState,
  type EnforcementLike,
  type LicenceLike,
} from "@/lib/licence-status";

/**
 * Licence validity pill, computed on read. Adds "expires in N days" for
 * provisional licences. Pass the facility's compliance cases so an open
 * restriction shows as "Licensed with restrictions" (same wording as the
 * public directory).
 */
export function LicenceBadge({
  licence,
  enforcement = [],
  showExpiry = true,
}: {
  licence: LicenceLike;
  enforcement?: EnforcementLike[];
  showExpiry?: boolean;
}) {
  const state = licenceState(licence);
  const standing = licenceStandingFor(licence, enforcement);
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <Badge tone={standing?.tone ?? LICENCE_STATE_TONE[state]} dot>
        {standing?.label ?? LICENCE_STATE_LABEL[state]}
      </Badge>
      {standing?.underAppeal && <span className="text-sm text-muted">Under appeal</span>}
      {showExpiry && (state === "PROVISIONAL" || state === "EXPIRING" || state === "EXPIRED") && (
        <span className={state === "PROVISIONAL" ? "text-sm text-muted" : "text-sm font-medium text-danger-700"}>
          {expiryText(licence.expiresAt)}
        </span>
      )}
    </span>
  );
}
