import { describe, expect, it } from "vitest";
import {
  auditQuery,
  auditWhere,
  hasAuditFilter,
  isIsoDate,
  parseAuditFilter,
} from "@/app/admin/compliance/_lib/audit-filter";

describe("parseAuditFilter", () => {
  it("reads every known filter from the URL", () => {
    const sp = new URLSearchParams("q=admin&action=WRITE&record=Setting&outcome=DENIED&role=ADMIN&from=2026-12-01&to=2026-12-21&page=3");
    const { filter, invalid } = parseAuditFilter(sp);
    expect(invalid).toEqual([]);
    expect(filter).toEqual({
      q: "admin",
      action: "WRITE",
      record: "Setting",
      outcome: "DENIED",
      role: "ADMIN",
      from: "2026-12-01",
      to: "2026-12-21",
      page: 3,
    });
    expect(hasAuditFilter(filter)).toBe(true);
  });

  it("drops and names unknown or malformed values", () => {
    const { filter, invalid } = parseAuditFilter({
      action: "HACK",
      record: "User; DROP",
      outcome: "MAYBE",
      role: "ROOT",
      from: "2026-02-30",
      to: "21/12/2026",
      page: "0",
      q: "x".repeat(101),
    });
    expect(filter).toEqual({ page: 1 });
    expect(invalid.sort()).toEqual(["action", "from", "outcome", "page", "q", "record", "role", "to"]);
    expect(hasAuditFilter(filter)).toBe(false);
  });

  it("refuses an end date before the start date", () => {
    const { filter, invalid } = parseAuditFilter({ from: "2026-12-21", to: "2026-12-01" });
    expect(filter).toEqual({ from: "2026-12-21", page: 1 });
    expect(invalid).toEqual(["to"]);
  });

  it("ignores blank values and inherited object keys", () => {
    expect(parseAuditFilter({ q: "  ", action: "" }).invalid).toEqual([]);
    expect(parseAuditFilter({ action: "toString", outcome: "constructor" }).invalid).toEqual(["action", "outcome"]);
  });
});

describe("isIsoDate", () => {
  it("accepts real dates only", () => {
    expect(isIsoDate("2026-12-21")).toBe(true);
    expect(isIsoDate("2024-02-29")).toBe(true);
    expect(isIsoDate("2026-02-29")).toBe(false);
    expect(isIsoDate("2026-13-01")).toBe(false);
    expect(isIsoDate("2026-1-1")).toBe(false);
  });
});

describe("auditWhere", () => {
  it("is empty without filters", () => {
    expect(auditWhere({ page: 1 })).toEqual({});
  });

  it("makes the end date inclusive of the whole day", () => {
    const w = auditWhere({ from: "2026-12-01", to: "2026-12-21", page: 1 }) as { AND: { occurredAt: { gte?: Date; lt?: Date } }[] };
    const gte = w.AND[0].occurredAt.gte!;
    const lt = w.AND[1].occurredAt.lt!;
    expect(gte.getDate()).toBe(1);
    expect(lt.getMonth()).toBe(11);
    expect(lt.getDate()).toBe(22);
    expect(lt.getHours()).toBe(0);
  });

  it("searches email and record id without case", () => {
    expect(auditWhere({ q: "Admin", page: 1 })).toEqual({
      AND: [
        {
          OR: [
            { actorEmail: { contains: "Admin", mode: "insensitive" } },
            { resourceId: { contains: "Admin", mode: "insensitive" } },
          ],
        },
      ],
    });
  });
});

describe("auditQuery", () => {
  it("keeps the filters and adds the page past the first", () => {
    const f = { action: "WRITE", role: "ADMIN", page: 1 };
    expect(auditQuery(f)).toBe("?action=WRITE&role=ADMIN");
    expect(auditQuery(f, 2)).toBe("?action=WRITE&role=ADMIN&page=2");
    expect(auditQuery({ page: 4 }, 1)).toBe("");
  });
});
