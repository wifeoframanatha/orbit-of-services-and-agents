import { describe, expect, it } from "vitest";
import { isActiveAssignment, isFirmIncoming, isVendorAssignment } from "@/lib/vendor-requests";

describe("Vendor Firm to Assignments", () => {
  it("keeps assigned requests in Firm until vendor activation", () => {
    expect(isFirmIncoming("assigned")).toBe(true);
    expect(isVendorAssignment("assigned")).toBe(false);
  });
  it("moves accepted requests from incoming Firm requests into active Assignments", () => {
    expect(isFirmIncoming("accepted")).toBe(false);
    expect(isVendorAssignment("accepted")).toBe(true);
    expect(isActiveAssignment("accepted")).toBe(true);
  });
  it("shows active firm requests directly in Assignments without another activation", () => {
    expect(isVendorAssignment("in_progress")).toBe(true);
    expect(isFirmIncoming("in_progress")).toBe(false);
  });
});