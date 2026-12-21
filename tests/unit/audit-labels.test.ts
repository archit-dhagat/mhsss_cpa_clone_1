import { describe, expect, it } from "vitest";
import { resourceLabel } from "@/app/admin/compliance/_lib/audit-labels";

describe("resourceLabel", () => {
  it("uses the plain label for known record types", () => {
    expect(resourceLabel("User")).toBe("Account");
    expect(resourceLabel("TrainingCourse")).toBe("Training course");
    expect(resourceLabel("Application")).toBe("Licence application");
  });

  it("never shows a raw CamelCase type name", () => {
    expect(resourceLabel("BackgroundCheck")).toBe("Background check");
    expect(resourceLabel("Facility")).toBe("Facility");
  });
});
