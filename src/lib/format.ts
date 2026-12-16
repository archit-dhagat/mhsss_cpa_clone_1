import { format, formatDistanceToNow } from "date-fns";

export function fmtDate(d: Date | string | null | undefined): string {
  if (!d) return "—";
  return format(new Date(d), "MMM d, yyyy");
}

export function fmtDateTime(d: Date | string | null | undefined): string {
  if (!d) return "—";
  return format(new Date(d), "MMM d, yyyy 'at' h:mm a");
}

export function fmtRelative(d: Date | string | null | undefined): string {
  if (!d) return "—";
  return formatDistanceToNow(new Date(d), { addSuffix: true });
}

export function fmtMoney(n: number | null | undefined): string {
  if (n == null) return "—";
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);
}

// License fee schedule for the demo (Georgia baseline).
export function calcLicenseFee(licenseType: "CCLC" | "FCCLH", capacity: number): number {
  if (licenseType === "FCCLH") return 50;
  if (capacity <= 25) return 50;
  if (capacity <= 50) return 100;
  if (capacity <= 100) return 150;
  if (capacity <= 200) return 200;
  return 250;
}

export function generateLicenseNumber(licenseType: "CCLC" | "FCCLH"): string {
  const prefix = licenseType === "CCLC" ? "CCLC" : "FCCLH";
  const num = Math.floor(100000 + Math.random() * 900000);
  return `${prefix}-${num}`;
}
