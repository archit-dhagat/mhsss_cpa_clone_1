// Server-only: the outside services the portal connects to, and their state
// in this demo. Shared by the admin overview and /admin/integrations.
import { prisma } from "@/lib/db";
import { getProvider, providerName } from "@/lib/training/provider";

export type IntegrationState = "connected" | "demo" | "soon" | "off";

export interface Integration {
  name: string;
  purpose: string;
  state: IntegrationState;
  stateLabel: string;
  /** Last activity, when the portal records one. */
  lastAt: Date | null;
  href?: string;
}

export const STATE_TONE: Record<IntegrationState, "success" | "info" | "neutral" | "warn"> = {
  connected: "success",
  demo: "info",
  soon: "neutral",
  off: "neutral",
};

async function coursera(): Promise<Integration> {
  const base = { name: "Coursera", purpose: "Staff training records", href: "/admin/training" };
  const last = await prisma.trainingSyncRun.findFirst({ orderBy: { startedAt: "desc" }, select: { startedAt: true, finishedAt: true } });
  const lastAt = last ? last.finishedAt ?? last.startedAt : null;
  try {
    const name = providerName();
    const status = await getProvider().status();
    if (!status.connected) return { ...base, state: "off", stateLabel: "Not connected", lastAt };
    if (name === "mock") return { ...base, state: "demo", stateLabel: "Connected (demo data)", lastAt };
    if (name === "csv") return { ...base, state: "connected", stateLabel: "CSV import", lastAt };
    return { ...base, state: "connected", stateLabel: "Connected", lastAt };
  } catch {
    return { ...base, state: "off", stateLabel: "Not configured", lastAt };
  }
}

export async function getIntegrations(): Promise<Integration[]> {
  return [
    await coursera(),
    { name: "MMG", purpose: "Licence fee payments", state: "demo", stateLabel: "Demo only, no payment taken", lastAt: null },
    { name: "PayOS", purpose: "Licence fee payments", state: "demo", stateLabel: "Demo only, no payment taken", lastAt: null },
    { name: "MyGuyana e-ID", purpose: "Sign-in", state: "soon", stateLabel: "Coming soon", lastAt: null },
    { name: "Email", purpose: "Invites and status emails", state: "off", stateLabel: "Not connected, no email sent", lastAt: null },
    { name: "SMS", purpose: "Text message alerts", state: "off", stateLabel: "Not connected", lastAt: null },
  ];
}
