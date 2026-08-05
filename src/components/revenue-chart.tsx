"use client";

import { useMemo, useState } from "react";

type Period = "daily" | "weekly" | "monthly" | "yearly";
type RevenueOrder = { date: string; total: number };
type Bucket = { key: string; label: string; value: number };

const periodCopy: Record<Period, { label: string; description: string }> = {
  daily: { label: "Daily", description: "Last 7 days" }, weekly: { label: "Weekly", description: "Last 8 weeks" }, monthly: { label: "Monthly", description: "Last 6 months" }, yearly: { label: "Yearly", description: "Last 5 years" },
};
const iso = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const parseDate = (value: string) => { const [year, month, day] = value.split("-").map(Number); return new Date(year, month - 1, day); };
const addDays = (date: Date, days: number) => { const next = new Date(date); next.setDate(next.getDate() + days); return next; };
const startOfWeek = (date: Date) => addDays(date, -((date.getDay() + 6) % 7));
const compact = (value: number) => value >= 1_000_000 ? `${(value / 1_000_000).toFixed(value >= 10_000_000 ? 0 : 1)}m` : value >= 1_000 ? `${(value / 1_000).toFixed(value >= 10_000 ? 0 : 1)}k` : value.toFixed(value >= 10 ? 0 : 1);

function emptyBuckets(period: Period, todayValue: string): Bucket[] {
  const today = parseDate(todayValue);
  if (period === "daily") return Array.from({ length: 7 }, (_, index) => { const date = addDays(today, index - 6); return { key: iso(date), label: new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" }).format(date), value: 0 }; });
  if (period === "weekly") { const current = startOfWeek(today); return Array.from({ length: 8 }, (_, index) => { const date = addDays(current, (index - 7) * 7); return { key: iso(date), label: new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" }).format(date), value: 0 }; }); }
  if (period === "monthly") return Array.from({ length: 6 }, (_, index) => { const date = new Date(today.getFullYear(), today.getMonth() + index - 5, 1); return { key: iso(date).slice(0, 7), label: new Intl.DateTimeFormat("en-GB", { month: "short" }).format(date), value: 0 }; });
  return Array.from({ length: 5 }, (_, index) => { const year = today.getFullYear() + index - 4; return { key: String(year), label: String(year), value: 0 }; });
}
function bucketKey(period: Period, value: string) { const date = parseDate(value); if (period === "daily") return iso(date); if (period === "weekly") return iso(startOfWeek(date)); if (period === "monthly") return value.slice(0, 7); return value.slice(0, 4); }

export function RevenueChart({ orders, currency, today }: { orders: RevenueOrder[]; currency: string; today: string }) {
  const [period, setPeriod] = useState<Period>("monthly");
  const buckets = useMemo(() => { const rows = emptyBuckets(period, today), lookup = new Map(rows.map(row => [row.key, row])); for (const order of orders) { const row = lookup.get(bucketKey(period, order.date)); if (row) row.value += order.total; } return rows; }, [orders, period, today]);
  const total = buckets.reduce((sum, bucket) => sum + bucket.value, 0), maximum = Math.max(...buckets.map(bucket => bucket.value), 1);
  const magnitude = Math.pow(10, Math.max(0, Math.floor(Math.log10(maximum)) - 1)), ceiling = Math.ceil(maximum / magnitude) * magnitude;
  const points = buckets.map((bucket, index) => ({ ...bucket, x: index * (640 / (buckets.length - 1)), y: 200 - (bucket.value / ceiling) * 180 })), line = points.map(point => `${point.x},${point.y}`).join(" ");
  const currencyLabel = currency === "BHD" ? "BD" : currency;
  const formatValue = (value: number) => `${currencyLabel} ${value.toLocaleString("en-US", { minimumFractionDigits: 3, maximumFractionDigits: 3 })}`;
  const amount = formatValue(total);
  return <article className="card revenue-card"><div className="card-head"><div><span>Revenue overview</span><p>{periodCopy[period].description} · <b>{amount}</b></p></div><select className="select-button" aria-label="Revenue chart period" value={period} onChange={event => setPeriod(event.target.value as Period)}>{(Object.keys(periodCopy) as Period[]).map(option => <option value={option} key={option}>{periodCopy[option].label}</option>)}</select></div><div className="chart"><div className="y-labels">{[5, 4, 3, 2, 1, 0].map(step => <span key={step}>{compact(ceiling * step / 5)}</span>)}</div><svg viewBox="0 0 640 220" preserveAspectRatio="none" role="img" aria-label={`${periodCopy[period].label} revenue chart`}><defs><linearGradient id="revenue-area" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#d96c4d" stopOpacity=".25"/><stop offset="1" stopColor="#d96c4d" stopOpacity="0"/></linearGradient></defs><polygon className="area" points={`0,220 ${line} 640,220`}/><polyline className="line" points={line}/>{points.map(point => <circle className="chart-point" key={point.key} cx={point.x} cy={point.y} r="4"><title>{point.label}: {formatValue(point.value)}</title></circle>)}</svg><div className="chart-value-labels" aria-hidden="true">{points.map((point, index) => <span key={point.key} style={{ left: `${(index / (points.length - 1)) * 100}%`, top: `${(point.y / 220) * 100}%` }}>{formatValue(point.value)}</span>)}</div><div className="x-labels">{buckets.map(bucket => <span key={bucket.key}>{bucket.label}</span>)}</div></div></article>;
}
