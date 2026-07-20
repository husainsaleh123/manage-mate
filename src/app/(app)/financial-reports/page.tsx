import { createClient } from "@/lib/supabase/server";

type Report = "income" | "balance" | "cash-flow";
type Search = Promise<{ report?: string; from?: string; to?: string }>;

const isoDate = (date: Date) => date.toISOString().slice(0, 10);
const number = (value: unknown) => Number(value || 0);

function Money({ currency, value, strong = false }: { currency: string; value: number; strong?: boolean }) {
  const formatted = `${currency === "BHD" ? "BD" : currency} ${Math.abs(value).toLocaleString("en-US", { minimumFractionDigits: 3, maximumFractionDigits: 3 })}`;
  return <span className={`${value < 0 ? "report-negative" : ""} ${strong ? "report-strong" : ""}`}>{value < 0 ? `(${formatted})` : formatted}</span>;
}

function Row({ label, currency, value, total = false, note }: { label: string; currency: string; value: number; total?: boolean; note?: string }) {
  return <div className={`report-row ${total ? "total" : ""}`}><div><span>{label}</span>{note && <small>{note}</small>}</div><Money currency={currency} value={value} strong={total}/></div>;
}

export default async function FinancialReportsPage({ searchParams }: { searchParams: Search }) {
  const params = await searchParams;
  const now = new Date();
  const defaultFrom = `${now.getUTCFullYear()}-01-01`;
  const from = /^\d{4}-\d{2}-\d{2}$/.test(params.from || "") ? params.from! : defaultFrom;
  const to = /^\d{4}-\d{2}-\d{2}$/.test(params.to || "") ? params.to! : isoDate(now);
  const report: Report = params.report === "balance" || params.report === "cash-flow" ? params.report : "income";
  const supabase = await createClient();
  const db = supabase as any;

  const [organizationResult, ordersResult, expensesResult, productsResult, equipmentResult] = await Promise.all([
    db.from("organizations").select("currency").limit(1).maybeSingle(),
    db.from("orders").select("id,total,amount_paid,balance_due,order_date,status").lte("order_date", to).neq("status", "cancelled"),
    db.from("expenses").select("amount,created_at").lte("created_at", `${to}T23:59:59.999Z`),
    db.from("products").select("stock_quantity,cost"),
    db.from("equipment").select("cost,quantity_owned,purchase_date").lte("purchase_date", to),
  ]);
  const orders = ordersResult.data || [];
  const orderIds = orders.map((order: any) => order.id);
  const itemsResult = orderIds.length
    ? await db.from("order_items").select("order_id,quantity,product:products(cost)").in("order_id", orderIds)
    : { data: [], error: null };
  const costByOrder = new Map<string, number>();
  for (const item of itemsResult.data || []) {
    const product = Array.isArray(item.product) ? item.product[0] : item.product;
    costByOrder.set(item.order_id, (costByOrder.get(item.order_id) || 0) + number(item.quantity) * number(product?.cost));
  }

  const inPeriod = (date: string) => date.slice(0, 10) >= from && date.slice(0, 10) <= to;
  const periodOrders = orders.filter((order: any) => inPeriod(order.order_date));
  const periodExpenses = (expensesResult.data || []).filter((expense: any) => inPeriod(expense.created_at));
  const periodEquipment = (equipmentResult.data || []).filter((item: any) => inPeriod(item.purchase_date));
  const revenue = periodOrders.reduce((sum: number, order: any) => sum + number(order.total), 0);
  const cogs = periodOrders.reduce((sum: number, order: any) => sum + (costByOrder.get(order.id) || 0), 0);
  const operatingExpenses = periodExpenses.reduce((sum: number, expense: any) => sum + number(expense.amount), 0);
  const grossProfit = revenue - cogs;
  const netIncome = grossProfit - operatingExpenses;

  const allRevenue = orders.reduce((sum: number, order: any) => sum + number(order.total), 0);
  const allCogs = orders.reduce((sum: number, order: any) => sum + (costByOrder.get(order.id) || 0), 0);
  const allExpenses = (expensesResult.data || []).reduce((sum: number, expense: any) => sum + number(expense.amount), 0);
  const retainedEarnings = allRevenue - allCogs - allExpenses;
  const receivables = orders.reduce((sum: number, order: any) => sum + Math.max(0, number(order.balance_due)), 0);
  const inventory = (productsResult.data || []).reduce((sum: number, product: any) => sum + number(product.stock_quantity) * number(product.cost), 0);
  const equipment = (equipmentResult.data || []).reduce((sum: number, item: any) => sum + number(item.cost) * number(item.quantity_owned), 0);
  const collectionsToDate = orders.reduce((sum: number, order: any) => sum + number(order.amount_paid), 0);
  const cash = collectionsToDate - allExpenses - equipment;
  const totalAssets = cash + receivables + inventory + equipment;
  const openingCapital = totalAssets - retainedEarnings;

  const collections = periodOrders.reduce((sum: number, order: any) => sum + number(order.amount_paid), 0);
  const equipmentPurchases = periodEquipment.reduce((sum: number, item: any) => sum + number(item.cost) * number(item.quantity_owned), 0);
  const operatingCash = collections - operatingExpenses;
  const netCashChange = operatingCash - equipmentPurchases;
  const currency = organizationResult.data?.currency || "BHD";
  const error = organizationResult.error || ordersResult.error || expensesResult.error || productsResult.error || equipmentResult.error || itemsResult.error;
  const query = (next: Report) => `/financial-reports?report=${next}&from=${from}&to=${to}`;

  return <main className="page financial-reports-page">
    <div className="page-heading"><div><span className="eyebrow dark">Accounting overview</span><h1>Financial Reports</h1><p>Automatically calculated from your invoices, expenses, products, and equipment.</p></div></div>
    <form className="report-filters" method="get"><input type="hidden" name="report" value={report}/><label>From<input type="date" name="from" defaultValue={from}/></label><label>To<input type="date" name="to" defaultValue={to}/></label><button className="primary" type="submit">Apply period</button></form>
    {error && <p className="inventory-error">Some report data could not be loaded: {error.message}</p>}
    <nav className="report-tabs" aria-label="Financial statements"><a className={report === "income" ? "active" : ""} href={query("income")}>Income Statement</a><a className={report === "balance" ? "active" : ""} href={query("balance")}>Balance Sheet</a><a className={report === "cash-flow" ? "active" : ""} href={query("cash-flow")}>Cash Flow</a></nav>
    <section className="card report-statement">
      <header><span>{report === "income" ? "Income Statement" : report === "balance" ? "Balance Sheet" : "Statement of Cash Flows"}</span><h2>{report === "balance" ? `As at ${to}` : `${from} — ${to}`}</h2><p>Amounts in {currency}</p></header>
      {report === "income" && <div className="report-body"><h3>Revenue</h3><Row label="Sales revenue" currency={currency} value={revenue}/><Row label="Total revenue" currency={currency} value={revenue} total/><h3>Cost of sales</h3><Row label="Cost of goods sold" currency={currency} value={-cogs} note="Product cost × invoiced quantity"/><Row label="Gross profit" currency={currency} value={grossProfit} total/><h3>Operating expenses</h3><Row label="Business expenses" currency={currency} value={-operatingExpenses}/><Row label="Net income" currency={currency} value={netIncome} total/></div>}
      {report === "balance" && <div className="report-body"><h3>Assets</h3><Row label="Cash" currency={currency} value={cash}/><Row label="Accounts receivable" currency={currency} value={receivables}/><Row label="Inventory" currency={currency} value={inventory} note="Current stock valued at product cost"/><Row label="Equipment" currency={currency} value={equipment} note="Recorded cost; depreciation is not yet tracked"/><Row label="Total assets" currency={currency} value={totalAssets} total/><h3>Liabilities and equity</h3><Row label="Recorded liabilities" currency={currency} value={0}/><Row label="Opening balance / owner capital" currency={currency} value={openingCapital}/><Row label="Retained earnings" currency={currency} value={retainedEarnings}/><Row label="Total liabilities and equity" currency={currency} value={totalAssets} total/></div>}
      {report === "cash-flow" && <div className="report-body"><h3>Operating activities</h3><Row label="Cash collected from customers" currency={currency} value={collections}/><Row label="Cash paid for expenses" currency={currency} value={-operatingExpenses}/><Row label="Net cash from operating activities" currency={currency} value={operatingCash} total/><h3>Investing activities</h3><Row label="Equipment purchases" currency={currency} value={-equipmentPurchases}/><Row label="Net cash from investing activities" currency={currency} value={-equipmentPurchases} total/><h3>Net movement</h3><Row label="Net increase / (decrease) in cash" currency={currency} value={netCashChange} total/></div>}
    </section>
    <p className="report-note">Reports use non-cancelled invoices. Product purchases, tax, loans, payables, depreciation, and opening bank balances are not tracked separately, so the balance sheet shows an automatically calculated opening balance / owner capital.</p>
  </main>;
}
