import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", () => ({ prisma: {} }));

import { nextOccurredAt } from "@/lib/compliance/audit";

describe("nextOccurredAt", () => {
  it("uses now when the chain is empty or the last row is older", () => {
    const now = new Date("2026-12-20T10:00:00.000Z");
    expect(nextOccurredAt(null, now)).toEqual(now);
    expect(nextOccurredAt(new Date("2026-12-20T09:59:59.999Z"), now)).toEqual(now);
  });

  it("is always after the last row, so occurredAt order is chain order", () => {
    const last = new Date("2026-12-20T10:00:00.000Z");
    expect(nextOccurredAt(last, new Date(last)).getTime()).toBe(last.getTime() + 1);
    expect(nextOccurredAt(last, new Date("2026-12-20T09:00:00.000Z")).getTime()).toBe(last.getTime() + 1);
  });
});
