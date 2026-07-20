import { ExpenseInventory } from "@/components/expense-inventory";
import { PageHeading } from "@/components/page-heading";
import { createClient } from "@/lib/supabase/server";

export default async function ExpensesPage({ searchParams }: { searchParams: Promise<{ new?: string }> }) {
  const query = await searchParams, supabase = await createClient();
  const [expenseResult, organizationResult] = await Promise.all([(supabase as any).from("expenses").select("id,name,amount,notes,created_at").order("created_at", { ascending: false }), (supabase as any).from("organizations").select("currency").limit(1).maybeSingle()]);
  const rows = (expenseResult.data || []).map((expense: any) => ({ id: expense.id, name: expense.name, amount: Number(expense.amount), notes: expense.notes || "", createdAt: expense.created_at }));
  return <main className="page data-page products-page"><PageHeading title="Expenses" description="Record business expenses and track your total spending." action=""/><ExpenseInventory initialRows={rows} currency={organizationResult.data?.currency || "BHD"} initiallyOpen={query.new === "true"} initialError={expenseResult.error?.message || organizationResult.error?.message || ""}/></main>;
}
