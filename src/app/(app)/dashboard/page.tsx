import Link from "next/link";
import { Icon } from "@/components/icons";
import { createClient } from "@/lib/supabase/server";
import { LiveDateTime } from "@/components/live-date-time";

const money = (currency: string, value: number) => `${currency === "BHD" ? "BD" : currency} ${value.toLocaleString("en-US", { minimumFractionDigits: 3, maximumFractionDigits: 3 })}`;

export default async function DashboardPage() {
  const supabase = await createClient();
  const db = supabase as any;
  const [organizationResult, ordersResult, expensesResult] = await Promise.all([
    db.from("organizations").select("name,currency,revenue_target").limit(1).maybeSingle(),
    db.from("orders").select("id,total,status").neq("status", "cancelled"),
    db.from("expenses").select("id,name,amount,created_at").order("created_at", { ascending: false }),
  ]);
  const orders = ordersResult.data || [];
  const revenue = orders.reduce((sum: number, order: any) => sum + Number(order.total), 0);
  const expenses = (expensesResult.data || []).reduce((sum: number, expense: any) => sum + Number(expense.amount), 0);
  const recentExpenses = (expensesResult.data || []).slice(0, 4);
  const profit = revenue - expenses;
  const target = Number(organizationResult.data?.revenue_target || 0);
  const gap = Math.max(0, target - revenue);
  const currency = organizationResult.data?.currency || "BHD";
  const businessName = organizationResult.data?.name || "My Business";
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
    <section className="overview-grid"><article className="card revenue-card"><div className="card-head"><div><span>Revenue overview</span><p>Last 6 months</p></div><button className="select-button">Monthly⌄</button></div><div className="chart"><div className="y-labels"><span>5k</span><span>4k</span><span>3k</span><span>2k</span><span>1k</span><span>0</span></div><svg viewBox="0 0 640 220" preserveAspectRatio="none"><defs><linearGradient id="area" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#d96c4d" stopOpacity=".25"/><stop offset="1" stopColor="#d96c4d" stopOpacity="0"/></linearGradient></defs><path className="area" d="M0 182 C65 170 90 143 132 150 S210 120 265 132 S340 88 395 102 S470 84 520 72 S590 35 640 42 L640 220 L0 220Z"/><path className="line" d="M0 182 C65 170 90 143 132 150 S210 120 265 132 S340 88 395 102 S470 84 520 72 S590 35 640 42"/></svg><div className="x-labels"><span>Feb</span><span>Mar</span><span>Apr</span><span>May</span><span>Jun</span><span>Jul</span></div></div></article>
      <article className="card stock-card expense-summary-card"><div className="card-head"><div><span>Expense summary</span><p>Latest business expenses</p></div><Link className="link-button" href="/expenses">View all <Icon name="arrow" size={15}/></Link></div>{recentExpenses.map((expense: any, index: number) => <div className="stock-row expense-summary-row" key={expense.id}><span className={`stock-icon s${index}`}><Icon name="expense" size={18}/></span><div><b>{expense.name}</b><small>{new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Bahrain" }).format(new Date(expense.created_at))}</small></div><strong>{money(currency, Number(expense.amount))}</strong></div>)}{!recentExpenses.length && <div className="expense-summary-empty"><Icon name="expense" size={22}/><span>No expenses recorded yet.</span></div>}<Link className="restock expense-summary-link" href="/expenses">Review expenses</Link></article></section>
  </main>;
}
