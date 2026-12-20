import type { EnrollmentRow, TrainingState } from "./types";
import { createMockProvider } from "./mock";

// The training provider behind the portal, chosen by TRAINING_PROVIDER:
//   mock          (default) deterministic demo provider, no credentials
//   csv           progress arrives by uploading Coursera's report export;
//                 invites are recorded in the portal and sent from Coursera
//   coursera-api  Coursera Business API: not built yet (needs credentials
//                 and the agreement in place)

export type { EnrollmentRow } from "./types";

/** What the portal sends a provider about a person: never an e-ID or national ID. */
export interface ProviderStaff {
  externalId: string;
  fullName: string;
  email: string | null;
  trainingState: TrainingState | string;
}

export interface ProviderActionResult {
  ok: boolean;
  state: TrainingState;
  detail?: string;
}

export interface ProviderStatus {
  connected: boolean;
  mode: string;
  detail?: string;
}

export interface TrainingProvider {
  name: string;
  invite(staff: ProviderStaff): Promise<ProviderActionResult>;
  remove(staff: ProviderStaff): Promise<ProviderActionResult>;
  fetchProgress(): Promise<EnrollmentRow[]>;
  status(): Promise<ProviderStatus>;
}

export type ProviderName = "mock" | "csv" | "coursera-api";

export function providerName(env: string | undefined = process.env.TRAINING_PROVIDER): ProviderName {
  const v = (env ?? "").trim().toLowerCase();
  if (v === "" || v === "mock") return "mock";
  if (v === "csv") return "csv";
  if (v === "coursera-api") return "coursera-api";
  throw new Error(`Unknown TRAINING_PROVIDER "${env}". Use mock, csv or coursera-api.`);
}

export function createCsvProvider(): TrainingProvider {
  return {
    name: "csv",
    async invite(staff) {
      // Recorded in the portal; the invitation itself is sent from Coursera.
      return { ok: true, state: staff.trainingState === "MEMBER" ? "MEMBER" : "INVITED" };
    },
    async remove() {
      return { ok: true, state: "REMOVED" };
    },
    async fetchProgress() {
      return []; // progress comes in through the CSV upload
    },
    async status() {
      return { connected: true, mode: "csv", detail: "Progress is imported from Coursera's report export." };
    },
  };
}

export function getProvider(env: string | undefined = process.env.TRAINING_PROVIDER): TrainingProvider {
  switch (providerName(env)) {
    case "mock":
      return createMockProvider();
    case "csv":
      return createCsvProvider();
    case "coursera-api":
      throw new Error(
        "The Coursera API provider is not configured yet. Set TRAINING_PROVIDER to mock or csv."
      );
  }
}
