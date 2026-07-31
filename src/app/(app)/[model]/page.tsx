import { notFound } from "next/navigation";
import { DataTable } from "@/components/data-table";
import { PageHeading } from "@/components/page-heading";
import { ProductInventory } from "@/components/product-inventory";
import { CustomerInventory } from "@/components/customer-inventory";
import { InvoiceInventory } from "@/components/invoice-inventory";
import { SupplierInventory } from "@/components/supplier-inventory";
import { modelPages } from "@/data/mock";
import { createClient } from "@/lib/supabase/server";
import type { Customer, Product, ProductCategory, Supplier } from "@/types/database";

export default async function ModelPage({ params, searchParams }: { params: Promise<{ model: string }>; searchParams: Promise<{ new?: string; invoice?: string }> }) {
  const { model } = await params; const data = modelPages[model as keyof typeof modelPages]; if (!data) notFound();
  if (model === "products") {
    const query = await searchParams;
    const productData = modelPages.products;
    const supabase = await createClient();
    const [productsResult, suppliersResult] = await Promise.all([
      (supabase as any).from("products").select("id,name,price,category,image_url,stock_quantity,description,supplier_id,created_at").order("created_at", { ascending: false }),
      (supabase as any).from("suppliers").select("id,name").order("name"),
    ]);
    const products = (productsResult.data || []) as Pick<Product, "id" | "name" | "price" | "category" | "image_url" | "stock_quantity" | "description" | "supplier_id" | "created_at">[];
    const suppliers = (suppliersResult.data || []) as Pick<Supplier, "id" | "name">[];
    const supplierOptions = (suppliers || []).map(supplier => ({ id: supplier.id, name: supplier.name }));
    const supplierNames = new Map(supplierOptions.map(supplier => [supplier.id, supplier.name]));
    const initialRows = (products || []).map(product => ({ id: product.id, item: product.name, price: Number(product.price), category: product.category as ProductCategory, imageUrl: product.image_url || undefined, stock: product.stock_quantity, supplierId: product.supplier_id, supplier: product.supplier_id ? supplierNames.get(product.supplier_id) : undefined, description: product.description || "", createdAt: product.created_at }));
    const initialError = productsResult.error?.message || suppliersResult.error?.message || "";
    return <main className="page data-page products-page"><PageHeading title={productData.title} description={productData.description} action=""/><ProductInventory initialRows={initialRows} supplierOptions={supplierOptions} initiallyOpen={query.new === "true"} initialError={initialError}/></main>;
  }
  if (model === "customers") {
    const query = await searchParams;
    const supabase = await createClient();
    const result = await (supabase as any).from("customers").select("id,name,address,phone,email,vat_rate,status,notes").order("created_at", { ascending: false });
    const customers = (result.data || []) as Pick<Customer, "id" | "name" | "address" | "phone" | "email" | "vat_rate" | "status" | "notes">[];
    const initialRows = customers.map(customer => ({ id: customer.id, name: customer.name, address: customer.address || "", phone: customer.phone || "", email: customer.email || "", vatRate: Number(customer.vat_rate), status: customer.status, notes: customer.notes || "" }));
    return <main className="page data-page products-page"><PageHeading title="Customers" description="Know your customers and nurture every relationship." action=""/><CustomerInventory initialRows={initialRows} initiallyOpen={query.new === "true"} initialError={result.error?.message || ""}/></main>;
  }
  if (model === "orders") {
    const query = await searchParams; const supabase = await createClient(); const db = supabase as any;
    const [customerResult, productResult, invoiceResult, itemResult, organizationResult] = await Promise.all([db.from("customers").select("id,name,address,phone,email").order("name"),db.from("products").select("id,name,price,stock_quantity").eq("active",true).order("name"),db.from("orders").select("id,order_number,order_date,updated_at,total,amount_paid,balance_due,customer_id,status,payment_method,notes").order("created_at",{ascending:false}),db.from("order_items").select("order_id,product_id,description,quantity,unit_price,discount"),db.from("organizations").select("name,commercial_registration,address,email,phone,logo_url").limit(1).maybeSingle()]);
    const customers=(customerResult.data||[]).map((c:any)=>({id:c.id,name:c.name,address:c.address||"",phone:c.phone||"",email:c.email||""})); const names=new Map(customers.map((c:{id:string;name:string})=>[c.id,c.name]));
    const products=(productResult.data||[]).map((p:any)=>({id:p.id,name:p.name,price:Number(p.price),stock:p.stock_quantity}));
    const initialInvoices=(invoiceResult.data||[]).map((i:any)=>({id:i.id,number:i.order_number,date:i.order_date,updatedAt:i.updated_at,customerId:i.customer_id,customer:names.get(i.customer_id)||"Unknown",total:Number(i.total),paid:Number(i.amount_paid),balance:Number(i.balance_due),status:i.status,paymentMethod:i.payment_method||"Cash",notes:i.notes||"",lines:(itemResult.data||[]).filter((line:any)=>line.order_id===i.id).map((line:any)=>({productId:line.product_id||"",name:line.description,unitPrice:Number(line.unit_price),quantity:Number(line.quantity),discount:Number(line.discount)}))}));
    const initialError=customerResult.error?.message||productResult.error?.message||invoiceResult.error?.message||itemResult.error?.message||organizationResult.error?.message||"";
    const business={name:organizationResult.data?.name||"My Business",commercialRegistration:organizationResult.data?.commercial_registration||"",address:organizationResult.data?.address||"",email:organizationResult.data?.email||"",phone:organizationResult.data?.phone||"",logoUrl:organizationResult.data?.logo_url||"",website:"https://www.daraltawawish.com/"};
    return <main className="page data-page products-page"><PageHeading title="Invoices" description="Create customer invoices and track outstanding balances." action=""/><InvoiceInventory business={business} customers={customers} products={products} initialInvoices={initialInvoices} initiallyOpen={query.new==="true"} initialViewingId={query.invoice} initialError={initialError}/></main>;
  }
  if (model === "suppliers") {
    const query = await searchParams;
    const supabase = await createClient();
    const result = await (supabase as any).from("suppliers").select("id,name,location,phone,contact_name,email,rating,notes").order("created_at", { ascending: false });
    const initialRows = (result.data || []).map((supplier: any) => ({ id: supplier.id, name: supplier.name, location: supplier.location || "", phone: supplier.phone || "", contactName: supplier.contact_name || "", email: supplier.email || "", rating: supplier.rating === null ? null : Number(supplier.rating), notes: supplier.notes || "" }));
    return <main className="page data-page products-page"><PageHeading title="Suppliers" description="Keep materials, partners, and purchasing organized." action=""/><SupplierInventory initialRows={initialRows} initiallyOpen={query.new === "true"} initialError={result.error?.message || ""}/></main>;
  }
  return <main className="page data-page"><PageHeading title={data.title} description={data.description} action={data.action}/><DataTable columns={[...data.columns]} rows={data.rows.map(row => [...row])} kind={data.title}/></main>;
}
