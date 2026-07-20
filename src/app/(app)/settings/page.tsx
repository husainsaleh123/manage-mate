import { PageHeading } from "@/components/page-heading";
import { SettingsForm } from "@/components/settings-form";
import { createClient } from "@/lib/supabase/server";

export default async function SettingsPage() {
  const supabase = await createClient();
  const { data, error } = await (supabase as any).from("organizations").select("id,name,currency,revenue_target,email").limit(1).maybeSingle();
  return <main className="page data-page settings-page"><PageHeading title="Settings" description="Make ManageMate feel like your own." action=""/>{error && <p className="inventory-error">Settings could not be loaded: {error.message}</p>}<SettingsForm initialData={data || null}/></main>;
}
