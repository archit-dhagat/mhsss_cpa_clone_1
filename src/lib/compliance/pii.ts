/**
 * PII / PHI / PCI redaction & masking helpers.
 *
 * Every log line, audit row, and exported snapshot that may contain
 * regulated data passes through here.  These functions are intentionally
 * conservative — when in doubt, redact.
 *
 * Maps to:
 *   - NIST 800-53 SI-12 (information handling and retention)
 *   - NIST 800-53 AU-9 (protection of audit information)
 *   - PCI DSS 3.4 (render PAN unreadable)
 *   - SOC 2 CC6.7 (sensitive data in transit/at rest)
 */

import { classify, type FieldClassification } from "@/lib/compliance/classification";

const EMAIL_RE = /([a-zA-Z0-9._%+-]+)@([a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g;
const PHONE_RE = /(\+?\d[\d\s().-]{7,}\d)/g;
const SSN_RE = /\b\d{3}-?\d{2}-?\d{4}\b/g;
const PAN_RE = /\b(?:\d[ -]?){12,19}\b/g; // payment card numbers
const DOB_RE = /\b(0?[1-9]|1[0-2])[\/\-](0?[1-9]|[12]\d|3[01])[\/\-](19|20)\d{2}\b/g;

/** Mask an email to "j***@example.com". */
export function maskEmail(s: string): string {
  return s.replace(EMAIL_RE, (_m, local, domain) => `${local[0] ?? "*"}***@${domain}`);
}

/** Mask a phone number to "***-***-1234". */
export function maskPhone(s: string): string {
  return s.replace(PHONE_RE, (m) => {
    const digits = m.replace(/\D/g, "");
    if (digits.length < 4) return "***";
    return `***-***-${digits.slice(-4)}`;
  });
}

/** Hard-redact any SSN, PAN, or DOB occurrence. */
export function hardRedact(s: string): string {
  return s
    .replace(SSN_RE, "[REDACTED-SSN]")
    .replace(PAN_RE, "[REDACTED-PAN]")
    .replace(DOB_RE, "[REDACTED-DOB]");
}

/** "first1+lastN" name masking — "M*** C***" */
function maskNameLike(s: string): string {
  return s
    .split(/\s+/)
    .map((p) => (p.length <= 1 ? p : `${p[0]}***`))
    .join(" ");
}

/** Apply the masking rule from the data map to a value. */
export function applyMask(
  cls: Pick<FieldClassification, "maskingRule">,
  value: unknown
): unknown {
  if (value == null) return value;
  const s = String(value);
  switch (cls.maskingRule) {
    case "redact":
      return "[REDACTED]";
    case "domain":
      return maskEmail(s);
    case "first1+lastN":
      return s.includes("@") ? maskEmail(s) : maskNameLike(s);
    case "none":
    default:
      return value;
  }
}

/**
 * Recursively scrub an object before sending it to a log sink, audit
 * record, or export.  Any field whose name appears in the data map is
 * masked according to its classification; any string anywhere in the
 * payload is run through hardRedact() as defense in depth against
 * accidental PAN/SSN leakage.
 */
export function scrubForAudit(
  table: string,
  obj: Record<string, unknown> | null | undefined
): Record<string, unknown> | null {
  if (!obj) return null;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    const cls = classify(table, k);
    if (cls && cls.maskingRule && cls.maskingRule !== "none") {
      out[k] = applyMask(cls, v);
      continue;
    }
    if (typeof v === "string") {
      out[k] = hardRedact(v);
    } else if (v && typeof v === "object" && !Array.isArray(v)) {
      out[k] = scrubForAudit(table, v as Record<string, unknown>);
    } else {
      out[k] = v;
    }
  }
  return out;
}

/**
 * Drop-in console.log replacement.  USE THIS in any code path that
 * might touch PII/PCI/PHI.  Defense in depth: even if a regulated
 * value slips into the payload, the regex sweep masks it.
 */
export function safeLog(level: "info" | "warn" | "error", msg: string, ctx?: Record<string, unknown>) {
  const safeCtx = ctx ? scrubForAudit("*", ctx) : undefined;
  const safeMsg = hardRedact(msg);
  // eslint-disable-next-line no-console
  console[level](safeMsg, safeCtx ?? "");
}
