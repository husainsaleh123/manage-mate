import { BusinessInfoEditor } from "@/components/business-info-editor";
import { ChangePasswordForm } from "@/components/change-password-form";
import { PageHeading } from "@/components/page-heading";
import { createClient } from "@/lib/supabase/server";

export default async function SettingsPage() {
  const supabase = await createClient();
  const [{ data, error }, { data: { user } }] = await Promise.all([(supabase as any).from("organizations").select("id,name,commercial_registration,currency,revenue_target,address,email,phone,tax_rate,logo_url,expense_categories,units,employees").limit(1).maybeSingle(), supabase.auth.getUser()]);
  return <main className="page data-page settings-page business-info-page"><PageHeading title="Settings" description="Manage your business profile and workspace settings." action=""/>{error && <p className="inventory-error">Settings could not be loaded: {error.message}</p>}<BusinessInfoEditor initialData={data || null}/><ChangePasswordForm initialEmail={user?.email || "Unknown"}/></main>;
}
