import { BusinessInfoEditor } from "@/components/business-info-editor";
import { PageHeading } from "@/components/page-heading";
import { createClient } from "@/lib/supabase/server";

export default async function BusinessInfoPage() {
  const supabase = await createClient();
  const { data, error } = await (supabase as any).from("organizations").select("id,name,currency,revenue_target,address,email,phone,tax_rate,logo_url,expense_categories,units,employees").limit(1).maybeSingle();
  return <main className="page data-page business-info-page"><PageHeading title="Business Info" description="Manage the information and lists used across your workspace." action=""/>{error && <p className="inventory-error">{error.message}</p>}<BusinessInfoEditor initialData={data || null}/></main>;
}
