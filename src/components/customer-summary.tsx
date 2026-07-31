"use client";

import { useMemo, useState } from "react";
import { Icon } from "./icons";

type Customer = { id: string; name: string };
type Invoice = { id: string; number: string; date: string; updatedAt: string; customerId: string; total: number; balance: number };
const money = (value: number) => `BD ${value.toFixed(3)}`;
const displayDate = (value: string) => new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(`${value}T00:00:00`));

export function CustomerSummary({ customers, invoices, initialCustomerId }: { customers: Customer[]; invoices: Invoice[]; initialCustomerId?: string }) {
  const [selectedId, setSelectedId] = useState(customers.some(customer => customer.id === initialCustomerId) ? initialCustomerId! : customers[0]?.id || "");
  const [customerQuery, setCustomerQuery] = useState(() => customers.find(customer => customer.id === selectedId)?.name || "");
  const [customerPickerOpen, setCustomerPickerOpen] = useState(false);
  const selected = customers.find(customer => customer.id === selectedId);
  const matchingCustomers = customers.filter(customer => customer.name.toLocaleLowerCase().includes(customerQuery.trim().toLocaleLowerCase()));
  const customerInvoices = useMemo(() => invoices.filter(invoice => invoice.customerId === selectedId).sort((a, b) => b.date.localeCompare(a.date) || b.updatedAt.localeCompare(a.updatedAt)), [invoices, selectedId]);
  const summary = useMemo(() => { const total = customerInvoices.reduce((sum, invoice) => sum + invoice.total, 0); return { total, average: customerInvoices.length ? total / customerInvoices.length : 0, balance: customerInvoices.reduce((sum, invoice) => sum + invoice.balance, 0) }; }, [customerInvoices]);

  return <section className="card customer-summary"><div className="customer-summary-head"><div><span className="eyebrow dark">Customer summary</span><h2>{selected?.name || "No customers yet"}</h2><p>Lifetime purchasing activity and outstanding balance.</p></div><label>Customer<div className="customer-picker summary-customer-picker" onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) { setCustomerPickerOpen(false); setCustomerQuery(selected?.name || ""); } }}><Icon name="search" size={17}/><input value={customerQuery} placeholder={customers.length ? "Search customers…" : "No customers"} disabled={!customers.length} autoComplete="off" aria-label="Search and select customer" aria-expanded={customerPickerOpen} onFocus={() => setCustomerPickerOpen(true)} onChange={event => { setCustomerQuery(event.target.value); setCustomerPickerOpen(true); }}/>{customerPickerOpen && <div className="product-picker-menu">{matchingCustomers.map(customer => <button type="button" key={customer.id} onMouseDown={event => event.preventDefault()} onClick={() => { setSelectedId(customer.id); setCustomerQuery(customer.name); setCustomerPickerOpen(false); }}><span>{customer.name}</span></button>)}{!matchingCustomers.length && <p>No customers found.</p>}</div>}</div></label></div><div className="customer-summary-metrics"><div><span>Invoices</span><strong>{customerInvoices.length}</strong></div><div><span>Total buying value</span><strong>{money(summary.total)}</strong></div><div><span>Average order</span><strong>{money(summary.average)}</strong></div><div><span>Balance due</span><strong className={summary.balance > 0 ? "due-text" : ""}>{money(summary.balance)}</strong></div></div><div className="customer-history"><h3>Previous invoices</h3><div className="table-wrap"><table><thead><tr><th>Invoice</th><th>Date</th><th>Total</th><th>Balance due</th><th/></tr></thead><tbody>{customerInvoices.map(invoice => <tr key={invoice.id}><td><b>{invoice.number}</b></td><td>{displayDate(invoice.date)}</td><td>{money(invoice.total)}</td><td><b>{money(invoice.balance)}</b></td><td><a className="invoice-link" href={`/orders?invoice=${invoice.id}`}>View invoice</a></td></tr>)}{!customerInvoices.length && <tr><td colSpan={5} className="empty-products">No invoices recorded for this customer.</td></tr>}</tbody></table></div></div></section>;
}
