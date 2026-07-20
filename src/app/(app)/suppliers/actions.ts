"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

async function organization() {
  const supabase = await createClient();
  const { data: member } = await (supabase as any).from("memberships").select("organization_id").limit(1).maybeSingle();
  if (member) return { supabase, id: member.organization_id as string };
  const { data, error } = await supabase.rpc("ensure_workspace");
  if (error) throw new Error(`Workspace setup failed: ${error.message}. Run migration 003 in Supabase.`);
  return { supabase, id: data as string };
}

function values(form: FormData) {
  const name = String(form.get("name") || "").trim();
  const location = String(form.get("location") || "").trim();
  const phone = String(form.get("phone") || "").trim();
  const ratingValue = String(form.get("rating") || "").trim();
  const rating = ratingValue === "" ? null : Number(ratingValue);
  if (!name || !location || !phone) throw new Error("Name, location, and contact number are required.");
  if (rating !== null && (!Number.isFinite(rating) || rating < 0 || rating > 5)) throw new Error("Rating must be between 0 and 5.");
  return { name, location, phone, contact_name: String(form.get("contact_name") || "").trim() || null, email: String(form.get("email") || "").trim().toLowerCase() || null, rating, notes: String(form.get("notes") || "").trim() || null };
}

const fields = "id,name,location,phone,contact_name,email,rating,notes";
export async function addSupplier(form: FormData) { try { const { supabase, id } = await organization(); const { data, error } = await (supabase as any).from("suppliers").insert({ organization_id: id, ...values(form) }).select(fields).single(); if (error) throw error; revalidatePath("/suppliers"); return { data, error: null }; } catch (error) { return { data: null, error: error instanceof Error ? error.message : "Supplier could not be saved." }; } }
export async function updateSupplier(form: FormData) { try { const supabase = await createClient(); const { data, error } = await (supabase as any).from("suppliers").update(values(form)).eq("id", String(form.get("id"))).select(fields).single(); if (error) throw error; revalidatePath("/suppliers"); return { data, error: null }; } catch (error) { return { data: null, error: error instanceof Error ? error.message : "Supplier could not be updated." }; } }
export async function deleteSupplier(id: string) { const supabase = await createClient(); const { error } = await (supabase as any).from("suppliers").delete().eq("id", id); if (error) return { error: error.message }; revalidatePath("/suppliers"); return { error: null }; }
