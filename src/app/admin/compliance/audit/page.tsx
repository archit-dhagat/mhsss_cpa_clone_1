import { CheckCircle2, XCircle } from "lucide-react";
import { prisma } from "@/lib/db";
import { Badge } from "@/components/ui/badge";
import { RecordList } from "@/components/staff/RecordList";
import { fmtDateTime } from "@/lib/format";
import { verifyAuditChain } from "@/lib/compliance/audit";
import { CLASSIFICATION_LABEL, CLASSIFICATION_TONE, type Classification } from "@/lib/compliance/classification";
import { ROLE_LABEL_GY } from "@/lib/roles";
import type { Role } from "@/lib/session";
import { SubPageHeader, plain } from "../_lib/SubPage";

export const dynamic = "force-dynamic";

const SHOW = 200;

const ACTION_LABEL: Record<string, string> = {
  LOGIN: "Signed in",
  LOGOUT: "Signed out",
  LOGIN_FAILED: "Sign-in failed",
  READ: "Viewed",
  WRITE: "Changed",
  DECISION: "Decision",
  EXPORT: "Exported",
  DELETE: "Deleted",
  PERMISSION_DENIED: "Access blocked",
};

const OUTCOME: Record<string, { label: string; tone: "success" | "warn" | "danger" }> = {
  SUCCESS: { label: "Success", tone: "success" },
  DENIED: { label: "Blocked", tone: "warn" },
  ERROR: { label: "Error", tone: "danger" },
};

const RESOURCE_LABEL: Record<string, string> = {
  License: "Licence",
  User: "Account",
  CapsApplication: "Subsidy case",
  AdoptionApplication: "Adoption case",
  AdoptionBoardDecision: "Adoption board decision",
  AdoptionCourtOrder: "Adoption court order",
  AdoptionHomeStudy: "Adoption home study",
  AdoptionNote: "Adoption note",
  ChildReferral: "Referral",
  ProtectionCase: "Protection case",
  Inspection: "Assessment",
};

export default async function AuditLogPage() {
  const [rows, total, chain] = await Promise.all([
    prisma.auditLog.findMany({ orderBy: { occurredAt: "desc" }, take: SHOW }),
    prisma.auditLog.count(),
    verifyAuditChain(),
  ]);

  return (
    <div className="space-y-6">
      <SubPageHeader title="Audit log" />

      <div className="card card-body flex flex-wrap items-center justify-between gap-3">
        {chain.ok ? (
          <p className="flex items-center gap-2 text-lg font-semibold text-success-700">
            <CheckCircle2 className="h-6 w-6" aria-hidden="true" /> Chain verified · {chain.checked} entries
          </p>
        ) : (
          <p className="flex items-center gap-2 text-lg font-semibold text-danger-700">
            <XCircle className="h-6 w-6" aria-hidden="true" /> Chain broken
          </p>
        )}
        <p className="text-[0.9375rem] text-muted">
          Latest {Math.min(rows.length, SHOW)} of {total}
        </p>
      </div>

      <RecordList
        titleHeader="Action"
        empty="No audit events yet"
        columns={["Who", "Record", "Data", "Outcome"]}
        rows={rows.map((r) => {
          const out = OUTCOME[r.outcome];
          const cls = r.classification as Classification;
          return {
            id: r.id,
            title: ACTION_LABEL[r.action] ?? plain(r.action),
            subtitle: fmtDateTime(r.occurredAt),
            cells: [
              <span key="w" className="block min-w-0">
                <span className="block truncate">{r.actorEmail ?? "—"}</span>
                {r.actorRole && (
                  <span className="block text-sm text-muted">{ROLE_LABEL_GY[r.actorRole as Role] ?? plain(r.actorRole)}</span>
                )}
              </span>,
              RESOURCE_LABEL[r.resourceType] ?? r.resourceType,
              <Badge key="c" tone={CLASSIFICATION_TONE[cls] ?? "neutral"}>
                {CLASSIFICATION_LABEL[cls] ?? plain(r.classification)}
              </Badge>,
              <Badge key="o" tone={out?.tone ?? "neutral"} dot>
                {out?.label ?? plain(r.outcome)}
              </Badge>,
            ],
          };
        })}
      />
    </div>
  );
}
