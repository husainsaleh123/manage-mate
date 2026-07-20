"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { ProductCategory } from "@/types/database";

async function getOrganizationId() {
  const supabase = await createClient();
  const db = supabase as any;
  const { data: membership } = await db.from("memberships").select("organization_id").limit(1).maybeSingle();
  if (membership) return { supabase, organizationId: membership.organization_id };

  const { data, error } = await supabase.rpc("ensure_workspace");
  if (error) throw new Error(`Workspace setup failed: ${error.message}. Run migration 003 in Supabase.`);
  return { supabase, organizationId: data as string };
}

export async function addProduct(formData: FormData) {
  try {
    const { supabase, organizationId } = await getOrganizationId();
    const { data, error } = await (supabase as any).from("products").insert({
      organization_id: organizationId,
      name: String(formData.get("item") || "").trim(),
      price: Number(formData.get("price")),
      category: String(formData.get("category")) as ProductCategory,
      supplier_id: String(formData.get("supplier_id") || "") || null,
      description: String(formData.get("description") || "").trim() || null,
      stock_quantity: Number(formData.get("stock")),
      image_url: String(formData.get("image_url") || "") || null,
      sku: null,
      cost: 0,
      low_stock_threshold: 5,
      active: true,
    }).select("id,name,price,category,image_url,stock_quantity,description,supplier_id,total_stock_value,created_at").single();
    if (error) throw error;
    revalidatePath("/products");
    return { data, error: null };
  } catch (error) {
    return { data: null, error: error instanceof Error ? error.message : "Product could not be saved." };
  }
}

export async function deleteProduct(productId: string) {
  const supabase = await createClient();
  const { error } = await (supabase as any).from("products").delete().eq("id", productId);
  if (error) return { error: error.message };
  revalidatePath("/products");
  return { error: null };
}

export async function updateProduct(formData: FormData) {
  try {
    const supabase = await createClient();
    const productId = String(formData.get("id") || "");
    const { data, error } = await (supabase as any).from("products").update({
      name: String(formData.get("item") || "").trim(),
      price: Number(formData.get("price")),
      category: String(formData.get("category")) as ProductCategory,
      supplier_id: String(formData.get("supplier_id") || "") || null,
      description: String(formData.get("description") || "").trim() || null,
      stock_quantity: Number(formData.get("stock")),
      image_url: String(formData.get("image_url") || "") || null,
    }).eq("id", productId).select("id,name,price,category,image_url,stock_quantity,description,supplier_id,total_stock_value,created_at").single();
    if (error) throw error;
    revalidatePath("/products");
    return { data, error: null };
  } catch (error) {
    return { data: null, error: error instanceof Error ? error.message : "Product could not be updated." };
  }
}
