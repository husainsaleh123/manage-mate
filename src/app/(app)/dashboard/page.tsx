import Link from "next/link";
import { Icon } from "@/components/icons";
import { createClient } from "@/lib/supabase/server";
import { LiveDateTime } from "@/components/live-date-time";
import { RevenueChart } from "@/components/revenue-chart";

const money = (currency: string, value: number) => `${currency === "BHD" ? "BD" : currency} ${value.toLocaleString("en-US", { minimumFractionDigits: 3, maximumFractionDigits: 3 })}`;

export default async function DashboardPage() {
  const supabase = await createClient();
  const db = supabase as any;
  const loadDashboard = () => Promise.all([
    db.from("organizations").select("name,currency,revenue_target").limit(1).maybeSingle(),
    db.from("orders").select("id,total,status,order_date").neq("status", "cancelled"),
    db.from("expenses").select("id,name,amount,created_at").order("created_at", { ascending: false }),
  ]);
  let [organizationResult, ordersResult, expensesResult] = await loadDashboard();
  const clockSkewError = [organizationResult.error, ordersResult.error, expensesResult.error].some(error => error?.message?.toLowerCase().includes("jwt issued at future"));
  if (clockSkewError) {
    const { error: refreshError } = await supabase.auth.refreshSession();
    if (!refreshError) [organizationResult, ordersResult, expensesResult] = await loadDashboard();
  }
  const orders = ordersResult.data || [];
  const revenue = orders.reduce((sum: number, order: any) => sum + Number(order.total), 0);
  const expenses = (expensesResult.data || []).reduce((sum: number, expense: any) => sum + Number(expense.amount), 0);
  const recentExpenses = (expensesResult.data || []).slice(0, 4);
  const profit = revenue - expenses;
  const target = Number(organizationResult.data?.revenue_target || 0);
  const gap = Math.max(0, target - revenue);
  const currency = organizationResult.data?.currency || "BHD";
  const businessName = organizationResult.data?.name || "My Business";
  const todayParts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bahrain", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
  const today = `${todayParts.find(part => part.type === "year")?.value}-${todayParts.find(part => part.type === "month")?.value}-${todayParts.find(part => part.type === "day")?.value}`;
  const financials = [
    { label: "Total revenue", value: money(currency, revenue), detail: `${orders.length} active invoice${orders.length === 1 ? "" : "s"}`, icon: "trend" as const, tone: "positive" },
    { label: "Total expenses", value: money(currency, expenses), detail: "Cost of invoiced products", icon: "order" as const, tone: "negative" },
    { label: "Net profit", value: money(currency, profit), detail: revenue ? `${((profit / revenue) * 100).toFixed(1)}% profit margin` : "No revenue recorded", icon: "trend" as const, tone: profit >= 0 ? "positive" : "negative" },
    { label: "Gap to target", value: money(currency, gap), detail: target > 0 ? `Target: ${money(currency, target)}` : "Set a target in Settings", icon: "target" as const, tone: gap > 0 ? "negative" : "positive" },
  ];
  const error = organizationResult.error?.message || ordersResult.error?.message || expensesResult.error?.message;
  return <main className="page dashboard"><div className="page-heading"><div><LiveDateTime initialNow={new Date().toISOString()}/><h1>Good morning, {businessName}.</h1><p>Here’s what’s happening with your business today.</p></div><Link className="primary" href="/orders?new=true"><Icon name="plus" size={18}/>Create order</Link></div>
    {error && <p className="inventory-error">Dashboard totals could not be loaded: {error}</p>}
    <section className="metrics financial-metrics">{financials.map(metric => <article className="metric card" key={metric.label}><div className={`metric-icon ${metric.tone === "negative" ? "warning" : ""}`}><Icon name={metric.icon} size={19}/></div><span>{metric.label}</span><strong>{metric.value}</strong><p className={metric.tone}>{metric.detail}</p></article>)}</section>
    <section className="overview-grid"><RevenueChart orders={orders.map((order: any) => ({ date: order.order_date, total: Number(order.total) }))} currency={currency} today={today}/>
      <article className="card stock-card expense-summary-card"><div className="card-head"><div><span>Expense summary</span><p>Latest business expenses</p></div><Link className="link-button" href="/expenses">View all <Icon name="arrow" size={15}/></Link></div>{recentExpenses.map((expense: any, index: number) => <div className="stock-row expense-summary-row" key={expense.id}><span className={`stock-icon s${index}`}><Icon name="expense" size={18}/></span><div><b>{expense.name}</b><small>{new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Bahrain" }).format(new Date(expense.created_at))}</small></div><strong>{money(currency, Number(expense.amount))}</strong></div>)}{!recentExpenses.length && <div className="expense-summary-empty"><Icon name="expense" size={22}/><span>No expenses recorded yet.</span></div>}<Link className="restock expense-summary-link" href="/expenses">Review expenses</Link></article></section>
  </main>;
}
