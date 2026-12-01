import { describe, expect, it } from "vitest";
import { isAdminRole } from "@/lib/roles";

describe("isAdminRole", () => {
  it("returns true only for ADMIN", () => {
    expect(isAdminRole("ADMIN")).toBe(true);
    expect(isAdminRole("VIEWER")).toBe(false);
    expect(isAdminRole(null)).toBe(false);
    expect(isAdminRole(undefined)).toBe(false);
  });
});
