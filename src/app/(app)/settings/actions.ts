"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function saveSettings(form: FormData) {
  try {
    const name = String(form.get("name") || "").trim();
    const currency = String(form.get("currency") || "BHD").trim();
    const email = String(form.get("email") || "").trim().toLowerCase();
    const revenueTarget = Number(form.get("revenue_target"));
    if (!name) throw new Error("Business name is required.");
    if (!email || !/^\S+@\S+\.\S+$/.test(email)) throw new Error("Enter a valid owner email.");
    if (!Number.isFinite(revenueTarget) || revenueTarget < 0) throw new Error("Revenue target must be zero or greater.");
    if (!["BHD", "USD", "AED", "SAR"].includes(currency)) throw new Error("Select a supported currency.");
    const supabase = await createClient();
    const db = supabase as any;
    const { data: member, error: memberError } = await db.from("memberships").select("organization_id").limit(1).maybeSingle();
    if (memberError || !member) throw memberError || new Error("Workspace not found.");
    const { data, error } = await db.from("organizations").update({ name, currency, email, revenue_target: revenueTarget }).eq("id", member.organization_id).select("id,name,currency,revenue_target,email").single();
    if (error) throw error;
    revalidatePath("/settings"); revalidatePath("/dashboard"); revalidatePath("/business-info"); revalidatePath("/financial-reports");
    return { data, error: null };
  } catch (error) { return { data: null, error: error instanceof Error ? error.message : "Settings could not be saved." }; }
}
