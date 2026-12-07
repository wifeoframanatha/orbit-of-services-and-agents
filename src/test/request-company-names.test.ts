import { beforeEach, describe, expect, it, vi } from "vitest";
const { rpc } = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc } }));
import { vendorCompanyNames } from "@/lib/request-company-names";

describe("Vendor company labels", () => {
  beforeEach(() => rpc.mockReset());
  it("loads names through the assignment-scoped RPC rather than querying private company profiles", async () => {
    rpc.mockResolvedValue({ data: [{ company_id: "company-1", legal_name: "Meridian Technologies" }], error: null });
    const names = await vendorCompanyNames();
    expect(rpc).toHaveBeenCalledWith("vendor_request_company_names");
    expect([...names.entries()]).toEqual([["company-1", "Meridian Technologies"]]);
    expect(names.has("unassigned-company")).toBe(false);
  });
  it("does not hide a company-access error", async () => {
    rpc.mockResolvedValue({ data: null, error: new Error("Access denied") });
    await expect(vendorCompanyNames()).rejects.toThrow("Access denied");
  });
});