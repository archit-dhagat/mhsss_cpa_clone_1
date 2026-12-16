/**
 * PCI DSS scope helpers — PLACEHOLDER.
 *
 * ──────────────────────────────────────────────────────────────────
 * IMPORTANT — REAL PCI POSTURE
 *
 *   Raw Primary Account Numbers (PANs), CVV/CVC, expiration dates,
 *   and cardholder-name combinations MUST NEVER reach this database
 *   or these servers.  Doing so would put the entire host
 *   environment in PCI DSS scope, requiring annual on-site assessment
 *   by a Qualified Security Assessor (QSA), quarterly ASV scans,
 *   full network segmentation, etc.
 *
 *   The supported pattern is:
 *     1. Browser renders a vault-hosted iframe (Stripe Gov, Paypoint,
 *        Worldpay Government Solutions, Elavon Converge Gov, etc.).
 *     2. Vault returns an opaque token to the browser.
 *     3. Browser sends ONLY the token to our API.
 *     4. We store ONLY the token in PaymentToken.
 *     5. We `charge(token, amount)` against the vault from a job
 *        running in a segregated, PCI-attested service account.
 *
 *   Functions below exist so the demo can simulate that flow
 *   end-to-end without ever handling card data.
 * ──────────────────────────────────────────────────────────────────
 *
 * Maps to:
 *   - PCI DSS 4.0 Req 3 (protect stored account data)
 *   - PCI DSS 4.0 Req 4 (protect cardholder data in transit)
 *   - PCI DSS 4.0 Req 12.8 (manage service providers)
 *   - SOC 2 CC6.1 / CC6.7
 *   - NIST 800-53 SC-8 / SC-13
 */

import { prisma } from "@/lib/db";
import { safeLog } from "@/lib/compliance/pii";

/**
 * Defense-in-depth: reject any string that looks like a real PAN.
 * Called by any route that accepts free-form input from a user.
 */
export function rejectIfLooksLikePan(s: string): void {
  const stripped = s.replace(/[\s-]/g, "");
  if (/^\d{12,19}$/.test(stripped) && passesLuhn(stripped)) {
    safeLog("error", "Payload contained a Luhn-valid PAN-shaped value; rejected", {});
    throw new Error("REJECTED_PCI_SCOPE_VIOLATION");
  }
}

function passesLuhn(num: string): boolean {
  let sum = 0;
  let alt = false;
  for (let i = num.length - 1; i >= 0; i--) {
    let n = parseInt(num.charAt(i), 10);
    if (alt) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    alt = !alt;
  }
  return sum % 10 === 0;
}

/**
 * Receive an opaque vault token from the browser and persist it for
 * later capture / refund / void.  We never see the PAN itself.
 */
export async function persistVaultToken(args: {
  token: string;
  vault: "STRIPE_GOV" | "PAYPOINT" | "WORLDPAY_GOV";
  cardBrand?: "VISA" | "MC" | "AMEX" | "DISC";
  last4?: string;
  expiryMonth?: number;
  expiryYear?: number;
  ownerEmail?: string;
}) {
  if (args.last4 && !/^\d{4}$/.test(args.last4)) {
    throw new Error("Invalid last4");
  }
  return prisma.paymentToken.create({
    data: {
      token: args.token,
      vault: args.vault,
      cardBrand: args.cardBrand,
      last4: args.last4,
      expiryMonth: args.expiryMonth,
      expiryYear: args.expiryYear,
      ownerEmail: args.ownerEmail,
    },
  });
}

/**
 * Authorize a charge against a stored vault token.  PLACEHOLDER —
 * production calls the vault's HTTPS API from a PCI-attested worker.
 */
export async function chargeToken(tokenId: string, _amountCents: number): Promise<{ ok: true; capturedAt: Date }> {
  const t = await prisma.paymentToken.findUnique({ where: { id: tokenId } });
  if (!t) throw new Error("Token not found");
  if (t.revokedAt) throw new Error("Token revoked");
  safeLog("info", "PaymentToken.charge (placeholder)", { tokenId: t.id, vault: t.vault });
  return { ok: true, capturedAt: new Date() };
}
