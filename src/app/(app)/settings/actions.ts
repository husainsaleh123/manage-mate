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

export async function changePassword(form: FormData) {
  try {
    const password = String(form.get("password") || "");
    const confirmation = String(form.get("password_confirmation") || "");
    if (password.length < 8) throw new Error("Use at least 8 characters for your new password.");
    if (password !== confirmation) throw new Error("The password confirmation does not match.");
    const supabase = await createClient();
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) throw new Error("Your session has expired. Sign in again before changing your password.");
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw error;
    return { error: null };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Password could not be changed." };
  }
}

export async function changeLoginEmail(form: FormData) {
  try {
    const email = String(form.get("login_email") || "").trim().toLowerCase();
    if (!email || !/^\S+@\S+\.\S+$/.test(email)) throw new Error("Enter a valid login email address.");
    const supabase = await createClient();
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) throw new Error("Your session has expired. Sign in again before changing your email.");
    if (user.email?.toLowerCase() === email) throw new Error("This is already your login email.");
    const { error } = await supabase.auth.updateUser({ email });
    if (error) throw error;
    return { error: null };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Login email could not be changed." };
  }
}
