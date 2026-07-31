"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

const parseList = (form: FormData, key: string) => { try { const value = JSON.parse(String(form.get(key) || "[]")); return Array.isArray(value) ? value : []; } catch { return []; } };

export async function saveBusinessInfo(form: FormData) {
  try {
    const supabase = await createClient();
    const { data: member, error: memberError } = await (supabase as any).from("memberships").select("organization_id").limit(1).maybeSingle();
    if (memberError || !member) throw memberError || new Error("Workspace not found.");
    const target = Number(form.get("revenue_target") || 0), taxRateValue = String(form.get("tax_rate") ?? "").trim(), taxRate = Number(taxRateValue);
    const name = String(form.get("name") || "").trim(), commercialRegistration = String(form.get("commercial_registration") || "").trim();
    if (!name) throw new Error("Business name is required.");
    if (!commercialRegistration) throw new Error("Commercial Registration (CR number) is required.");
    if (!Number.isFinite(target) || target < 0) throw new Error("Revenue target must be zero or greater.");
    if (!taxRateValue) throw new Error("Value Added Tax (VAT) percentage is required.");
    if (!Number.isFinite(taxRate) || taxRate < 0 || taxRate > 100) throw new Error("VAT percentage must be between 0 and 100.");
    const { data, error } = await (supabase as any).from("organizations").update({ name, commercial_registration: commercialRegistration, currency: String(form.get("currency") || "BHD").trim(), revenue_target: target, address: String(form.get("address") || "").trim() || null, email: String(form.get("email") || "").trim().toLowerCase() || null, phone: String(form.get("phone") || "").trim() || null, tax_rate: taxRate, logo_url: String(form.get("logo_url") || "").trim() || null, expense_categories: parseList(form, "expense_categories"), units: parseList(form, "units"), employees: parseList(form, "employees") }).eq("id", member.organization_id).select("*").single();
    if (error) throw error;
    revalidatePath("/settings"); revalidatePath("/dashboard"); revalidatePath("/orders"); revalidatePath("/financial-reports");
    return { data, error: null };
  } catch (error) { return { data: null, error: error instanceof Error ? error.message : "Business information could not be saved." }; }
}
