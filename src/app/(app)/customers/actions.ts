"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

async function organization() {
  const supabase = await createClient();
  const { data: member } = await (supabase as any).from("memberships").select("organization_id").limit(1).maybeSingle();
  if (member) return { supabase, id: member.organization_id as string };
  const { data, error } = await supabase.rpc("ensure_workspace");
  if (error) throw new Error(`Workspace setup failed: ${error.message}. Run migration 003 in Supabase.`);
  return { supabase, id: data };
}
const values = (form: FormData) => {
  const vatValue = String(form.get("vat_rate") ?? "").trim(), vatRate = Number(vatValue);
  if (!vatValue) throw new Error("Value Added Tax (VAT) percentage is required.");
  if (!Number.isFinite(vatRate) || vatRate < 0 || vatRate > 100) throw new Error("VAT percentage must be between 0 and 100.");
  return { name: String(form.get("name") || "").trim(), address: String(form.get("address") || "").trim() || null, phone: String(form.get("phone") || "").trim() || null, email: String(form.get("email") || "").trim().toLowerCase() || null, vat_rate: vatRate, status: String(form.get("status") || "Active"), notes: String(form.get("notes") || "").trim() || null };
};
export async function addCustomer(form: FormData) { try { const { supabase, id } = await organization(); const { data, error } = await (supabase as any).from("customers").insert({ organization_id: id, ...values(form) }).select("id,name,address,phone,email,vat_rate,status,notes").single(); if (error) throw error; revalidatePath("/customers"); return { data, error: null }; } catch (error) { return { data: null, error: error instanceof Error ? error.message : "Customer could not be saved." }; } }
export async function updateCustomer(form: FormData) { try { const supabase = await createClient(); const { data, error } = await (supabase as any).from("customers").update(values(form)).eq("id", String(form.get("id"))).select("id,name,address,phone,email,vat_rate,status,notes").single(); if (error) throw error; revalidatePath("/customers"); return { data, error: null }; } catch (error) { return { data: null, error: error instanceof Error ? error.message : "Customer could not be updated." }; } }
export async function deleteCustomer(id: string) { const supabase = await createClient(); const { error } = await (supabase as any).from("customers").delete().eq("id", id); if (error) return { error: error.message }; revalidatePath("/customers"); return { error: null }; }
