import { describe, expect, it } from "vitest";
import { phoneError } from "@/lib/phone";

describe("phoneError", () => {
  it("asks for a number when empty", () => {
    expect(phoneError("")).toBe("Enter a phone number");
    expect(phoneError("   ")).toBe("Enter a phone number");
  });
  it("explains the format when too short", () => {
    expect(phoneError("123")).toBe("Enter a 7-digit Guyana number, for example 600 1234");
    expect(phoneError("60-12")).toMatch(/7-digit/);
  });
  it("accepts 7 or more digits with spacing or a country code", () => {
    expect(phoneError("6001234")).toBeUndefined();
    expect(phoneError("600 1234")).toBeUndefined();
    expect(phoneError("+592 600-1234")).toBeUndefined();
  });
});
