"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

type RequestedLine = { productId: string; quantity: number; discount: number };
const paymentMethod = (form: FormData) => { const value = String(form.get("payment_method") || "Cash"); if (!["Cash", "BenefitPay", "Cheque"].includes(value)) throw new Error("Select a valid payment method."); return value; };
const errorMessage = (error: unknown, fallback: string) => {
  if (error instanceof Error) return error.message;
  if (error && typeof error === "object" && "message" in error && typeof error.message === "string") return error.message;
  return fallback;
};
const missingFunction = (error: unknown) =>
  !!error && typeof error === "object" && "code" in error &&
  ["PGRST202", "42883"].includes(String(error.code));

async function renumberInvoices(db: any, organizationId: string) {
  const {data:orders,error:listError}=await db.from("orders").select("id").eq("organization_id",organizationId).order("created_at").order("id");
  if(listError) throw listError;

  // Free the INV namespace first so shifting a number never violates the
  // organization/order-number unique constraint.
  for(const order of orders||[]){
    const {error}=await db.from("orders").update({order_number:`TMP-${order.id}`}).eq("id",order.id);
    if(error) throw error;
  }
  const numbers:{id:string;order_number:string}[]=[];
  for(const [index,order] of (orders||[]).entries()){
    const orderNumber=`INV-${String(index+1).padStart(4,"0")}`;
    const {error}=await db.from("orders").update({order_number:orderNumber}).eq("id",order.id);
    if(error) throw error;
    numbers.push({id:order.id,order_number:orderNumber});
  }
  return numbers;
}
export async function repairInvoiceNumbers(){
  try{
    const supabase=await createClient(),db=supabase as any;
    const {data:member,error:memberError}=await db.from("memberships").select("organization_id").limit(1).maybeSingle();
    if(memberError) throw memberError;
    if(!member) return{numbers:[],error:null};
    return{numbers:await renumberInvoices(db,member.organization_id),error:null};
  }catch(error){
    return{numbers:[],error:errorMessage(error,"Invoice numbers could not be updated.")};
  }
}
export async function createInvoice(form: FormData) {
  try {
    const supabase = await createClient(); const db = supabase as any;
    const { data: member } = await db.from("memberships").select("organization_id").limit(1).maybeSingle();
    if (!member) throw new Error("No workspace found. Add a product first or run migration 003.");
    const customerId=String(form.get("customer_id")||"");
    const requested=JSON.parse(String(form.get("lines")||"[]")) as RequestedLine[];
    if(!customerId||!requested.length) throw new Error("Select a customer and at least one product.");
    const ids=[...new Set(requested.map(line=>line.productId))];
    const {data:products,error:productError}=await db.from("products").select("id,name,price").in("id",ids);
    if(productError) throw productError;
    const prices=new Map<string,{id:string;name:string;price:number}>((products||[]).map((p:any)=>[p.id,p]));
    const lines=requested.map(line=>{const product=prices.get(line.productId);if(!product)throw new Error("A selected product is unavailable.");const quantity=Math.max(0,Number(line.quantity));const unitPrice=Number(product.price);const discount=Math.max(0,Number(line.discount)||0);if(quantity<=0)throw new Error("Quantity must be greater than zero.");return{product_id:product.id,description:product.name,quantity,unit_price:unitPrice,discount};});
    const subtotal=lines.reduce((sum,line)=>sum+line.quantity*line.unit_price,0), discount=lines.reduce((sum,line)=>sum+line.discount,0), total=Math.max(0,subtotal-discount), amountPaid=Math.max(0,Number(form.get("amount_paid"))||0);
    const {count,error:countError}=await db.from("orders").select("id",{count:"exact",head:true}).eq("organization_id",member.organization_id);if(countError)throw countError; const orderNumber=`INV-${String((count||0)+1).padStart(4,"0")}`;
    const {data:order,error:orderError}=await db.from("orders").insert({organization_id:member.organization_id,customer_id:customerId,order_number:orderNumber,status:amountPaid>=total?"delivered":"pending",order_date:new Date().toISOString().slice(0,10),subtotal,discount,total,amount_paid:amountPaid,payment_method:paymentMethod(form),notes:String(form.get("notes")||"").trim()||null}).select("id,order_number,order_date,updated_at,total,amount_paid,balance_due,customer_id,status,payment_method,notes").single();
    if(orderError) throw orderError;
    const {error:itemsError}=await db.from("order_items").insert(lines.map(line=>({order_id:order.id,...line})));
    if(itemsError){await db.from("orders").delete().eq("id",order.id);throw itemsError;}
    revalidatePath("/orders"); return {data:order,error:null};
  } catch(error){return{data:null,error:error instanceof Error?error.message:"Invoice could not be created."};}
}

export async function updateInvoice(form: FormData) {
  try {
    const supabase=await createClient(),db=supabase as any,id=String(form.get("id")||""); const requested=JSON.parse(String(form.get("lines")||"[]")) as RequestedLine[];
    const ids=[...new Set(requested.map(l=>l.productId))],{data:products,error:pe}=await db.from("products").select("id,name,price").in("id",ids);if(pe)throw pe;
    const map=new Map<string,{id:string;name:string;price:number}>((products||[]).map((p:any)=>[p.id,p])); const lines=requested.map(l=>{const p=map.get(l.productId);if(!p)throw new Error("A selected product is unavailable.");return{order_id:id,product_id:p.id,description:p.name,quantity:Number(l.quantity),unit_price:Number(p.price),discount:Math.max(0,Number(l.discount)||0)};});
    const subtotal=lines.reduce((s,l)=>s+l.quantity*l.unit_price,0),discount=lines.reduce((s,l)=>s+l.discount,0),total=Math.max(0,subtotal-discount),amountPaid=Math.max(0,Number(form.get("amount_paid"))||0);
    const {data,error}=await db.from("orders").update({customer_id:String(form.get("customer_id")),subtotal,discount,total,amount_paid:amountPaid,payment_method:paymentMethod(form),status:amountPaid>=total?"delivered":"pending",notes:String(form.get("notes")||"").trim()||null}).eq("id",id).select("id,order_number,order_date,updated_at,total,amount_paid,balance_due,customer_id,status,payment_method,notes").single();if(error)throw error;
    const {error:de}=await db.from("order_items").delete().eq("order_id",id);if(de)throw de; const {error:ie}=await db.from("order_items").insert(lines);if(ie)throw ie;
    revalidatePath("/orders");return{data,error:null};
  }catch(error){return{data:null,error:error instanceof Error?error.message:"Invoice could not be updated."};}
}
export async function deleteInvoice(id:string){
  try {
    const supabase=await createClient(),db=supabase as any;
    const {data,error}=await supabase.rpc("delete_and_renumber_invoice",{p_invoice_id:id} as any);
    let numbers:{id:string;order_number:string}[]=data||[];

    // Projects created before migration 012 do not have the atomic helper yet.
    // Keep deletion working there without depending on optional SQL functions.
    if(error){
      if(!missingFunction(error)) throw error;
      const {data:order,error:findError}=await db.from("orders").select("organization_id").eq("id",id).single();
      if(findError) throw findError;
      const {error:deleteError}=await db.from("orders").delete().eq("id",id);
      if(deleteError) throw deleteError;
      const {error:renumberError}=await supabase.rpc("renumber_invoices",{org_id:order.organization_id} as any);
      if(renumberError&&!missingFunction(renumberError)) throw renumberError;
      if(renumberError) numbers=await renumberInvoices(db,order.organization_id);
      else {
        const {data:remaining,error:listError}=await db.from("orders").select("id,order_number").eq("organization_id",order.organization_id).order("created_at").order("id");
        if(listError) throw listError;
        numbers=remaining||[];
      }
    }

    revalidatePath("/orders");revalidatePath("/customer-summary");
    return{numbers,error:null};
  }catch(error){
    return{numbers:[],error:errorMessage(error,"Invoice could not be deleted.")};
  }
}
