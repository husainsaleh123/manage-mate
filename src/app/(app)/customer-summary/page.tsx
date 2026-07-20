import { CustomerSummary } from "@/components/customer-summary";
import { PageHeading } from "@/components/page-heading";
import { createClient } from "@/lib/supabase/server";

export default async function CustomerSummaryPage({ searchParams }: { searchParams: Promise<{ customer?: string }> }) {
  const query = await searchParams;
  const supabase = await createClient();
  const db = supabase as any;
  const [customerResult, invoiceResult] = await Promise.all([
    db.from("customers").select("id,name").order("name"),
    db.from("orders").select("id,order_number,order_date,updated_at,total,balance_due,customer_id").order("order_date", { ascending: false }).order("updated_at", { ascending: false }),
  ]);
  const customers = (customerResult.data || []).map((customer: any) => ({ id: customer.id, name: customer.name }));
  const invoices = (invoiceResult.data || []).map((invoice: any) => ({ id: invoice.id, number: invoice.order_number, date: invoice.order_date, updatedAt: invoice.updated_at, customerId: invoice.customer_id, total: Number(invoice.total), balance: Number(invoice.balance_due) }));
  const error = customerResult.error?.message || invoiceResult.error?.message;
  return <main className="page data-page"><PageHeading title="Customer Summary" description="Review lifetime customer value, average orders, balances, and invoice history." action=""/>{error && <p className="inventory-error">{error}</p>}<CustomerSummary customers={customers} invoices={invoices} initialCustomerId={query.customer}/></main>;
}
