/**
 * Encryption-at-rest helpers — PLACEHOLDER.
 *
 * Production replaces these with envelope-encryption calls against a
 * FedRAMP-authorized KMS:
 *   - AWS GovCloud (US):  KMS + key alias  arn:aws-us-gov:kms:...
 *   - Azure Government:    Key Vault Managed HSM
 *   - GCP Assured Workloads: Cloud KMS + Cloud HSM
 *
 * The current implementation is a base64 round-trip — it lets the
 * rest of the codebase compile and exercises the call sites, but it
 * provides ZERO cryptographic protection and is intentionally loud
 * about that fact via the `__PLACEHOLDER` prefix.
 *
 * Maps to:
 *   - NIST 800-53 SC-12 / SC-13 / SC-28
 *   - PCI DSS 3.5 / 3.6
 *   - SOC 2 CC6.7
 *   - FedRAMP Moderate baseline (encryption-at-rest gates the ATO)
 */

import { safeLog } from "@/lib/compliance/pii";

const PLACEHOLDER_PREFIX = "__PLACEHOLDER_ENC_v1::";

/**
 * Envelope-encrypt a string value using a KMS-resident key.
 *
 * Production signature is identical; only the body changes.  Callers
 * MUST persist the returned string verbatim — it is not a plaintext
 * even though, in the demo, it visibly contains the input.
 */
export async function encryptAtRest(plaintext: string, keyAlias = process.env.KMS_KEY_ALIAS_PII ?? "aegis-pii-prod-2026"): Promise<string> {
  if (process.env.KMS_PROVIDER) {
    // TODO(production): call AWS KMS / Azure Key Vault / GCP KMS here.
    // Use envelope encryption: KMS-encrypted DEK + AES-GCM ciphertext.
    safeLog("warn", "KMS_PROVIDER set but client not implemented", { keyAlias });
  }
  // Demo placeholder — base64-only, no security guarantees.
  const b64 = Buffer.from(plaintext, "utf-8").toString("base64");
  return `${PLACEHOLDER_PREFIX}${keyAlias}:${b64}`;
}

export async function decryptAtRest(ciphertext: string): Promise<string> {
  if (!ciphertext.startsWith(PLACEHOLDER_PREFIX)) {
    // Already-plaintext legacy demo data; pass through.
    return ciphertext;
  }
  const payload = ciphertext.slice(PLACEHOLDER_PREFIX.length);
  const colonIdx = payload.indexOf(":");
  const b64 = colonIdx === -1 ? payload : payload.slice(colonIdx + 1);
  return Buffer.from(b64, "base64").toString("utf-8");
}

/**
 * Key rotation hook — called by a scheduled job (placeholder; never
 * runs in the demo).  Production updates EncryptionKey.rotatedAt and
 * issues a `kms:ScheduleKeyDeletion` for the prior key after the
 * configured grace window.
 */
export async function rotateKey(alias: string): Promise<{ ok: true; alias: string }> {
  safeLog("info", "Key rotation requested (placeholder)", { alias });
  return { ok: true, alias };
}
