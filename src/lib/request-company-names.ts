import { supabase } from "@/integrations/supabase/client";

// Only company names for this vendor's assigned requests are returned; private
// company fields continue to be protected by the existing company policies.
export async function vendorCompanyNames() {
  const { data, error } = await supabase.rpc("vendor_request_company_names");
  if (error) throw error;
  return new Map((data ?? []).map((c) => [c.company_id, c.legal_name]));
}