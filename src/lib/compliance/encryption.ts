/**
 * Encryption-at-rest helpers: PLACEHOLDER ONLY.
 *
 * The current implementation is a base64 round-trip. It lets call sites
 * compile and run, but it provides NO cryptographic protection and is
 * loud about that via the `__PLACEHOLDER` prefix. The admin console
 * reports field-level encryption as "Planned" (control DP-03) and the
 * seed registers no encryption keys, so the UI never claims otherwise.
 *
 * Production replaces the bodies with envelope encryption against a
 * managed key service chosen with the hosting provider.
 */

import { safeLog } from "@/lib/compliance/pii";

const PLACEHOLDER_PREFIX = "__PLACEHOLDER_ENC_v1::";

/**
 * Envelope-encrypt a string value (placeholder: base64 only).
 *
 * Production signature is identical; only the body changes.  Callers
 * MUST persist the returned string verbatim — it is not a plaintext
 * even though, in the demo, it visibly contains the input.
 */
export async function encryptAtRest(plaintext: string, keyAlias = process.env.KMS_KEY_ALIAS_PII ?? "cpa-pii"): Promise<string> {
  if (process.env.KMS_PROVIDER) {
    // TODO(production): call the managed key service here.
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
