"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { createInvoice, deleteInvoice, repairInvoiceNumbers, updateInvoice } from "@/app/(app)/orders/actions";
import { Icon } from "./icons";
import { DraftHint, useFormDraft } from "@/lib/use-form-draft";

type Customer = { id: string; name: string; address: string; phone: string; email: string };
type Business = { name: string; commercialRegistration: string; address: string; email: string; phone: string; logoUrl: string; website: string };
type Product = { id: string; name: string; price: number; stock: number };
type Line = { productId: string; quantity: number; discount: number; name?: string; unitPrice?: number };
type PaymentMethod = "Cash" | "BenefitPay" | "Cheque";
type Invoice = { id: string; number: string; date: string; updatedAt: string; customerId: string; customer: string; total: number; paid: number; balance: number; status: string; paymentMethod: PaymentMethod; notes: string; lines: Line[] };

const money = (value: number) => `BD ${value.toFixed(3)}`;
const INVOICES_PER_PAGE = 10;
const displayDate = (value: string) => new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(`${value}T00:00:00`));
const displayBahrainTime = (value: string) => new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: true, timeZone: "Asia/Bahrain" }).format(new Date(value));

export function InvoiceInventory({ business, customers, products, initialInvoices, initiallyOpen = false, initialViewingId, initialError = "" }: { business: Business; customers: Customer[]; products: Product[]; initialInvoices: Invoice[]; initiallyOpen?: boolean; initialViewingId?: string; initialError?: string }) {
  const [invoices, setInvoices] = useState(initialInvoices);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(initiallyOpen);
  const [editing, setEditing] = useState<Invoice | null>(null);
  const [viewing, setViewing] = useState<Invoice | null>(() => initialInvoices.find(invoice => invoice.id === initialViewingId) || null);
  const [removing, setRemoving] = useState<Invoice | null>(null);
  const [customerId, setCustomerId] = useState("");
  const [lines, setLines] = useState<Line[]>([{ productId: "", quantity: 1, discount: 0 }]);
  const [paid, setPaid] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("Cash");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState(initialError);
  const [saving, setSaving] = useState(false);
  const repairingNumbers = useRef(false);
  const draft = useFormDraft("manage-mate:draft:invoice", open && !editing, values => {
    setCustomerId(values.customer_id || "");
    setPaid(Number(values.amount_paid) || 0);
    setPaymentMethod((values.payment_method as PaymentMethod) || "Cash");
    setNotes(values.notes || "");
    try { setLines(values.lines ? JSON.parse(values.lines) : [{ productId: "", quantity: 1, discount: 0 }]); } catch { /* keep the current empty line */ }
  });
  useEffect(() => {
    if (open && !editing && draft.ready) draft.saveDraft();
  }, [open, editing, customerId, lines, paid, paymentMethod, notes, draft.ready, draft.saveDraft]);
  useEffect(() => {
    const actual=invoices.map(invoice=>invoice.number).sort();
    const expected=invoices.map((_,index)=>`INV-${String(index+1).padStart(4,"0")}`);
    if(repairingNumbers.current||actual.every((number,index)=>number===expected[index])) return;
    repairingNumbers.current=true;
    void repairInvoiceNumbers().then(result=>{
      // This is background maintenance; deletion errors are handled by the
      // delete action itself and should not be replaced by a repair warning.
      if(result.error)return;
      const numbers=new Map(result.numbers.map(item=>[item.id,item.order_number]));
      setInvoices(current=>current.map(invoice=>({...invoice,number:numbers.get(invoice.id)||invoice.number})));
    });
  }, [invoices]);

  const customer = customers.find(item => item.id === customerId);
  const filteredInvoices = useMemo(() => {
    const term = query.trim().toLocaleLowerCase();
    return term ? invoices.filter(invoice => invoice.customer.toLocaleLowerCase().includes(term)) : invoices;
  }, [invoices, query]);
  const pageCount = Math.max(1, Math.ceil(filteredInvoices.length / INVOICES_PER_PAGE));
  const paginatedInvoices = filteredInvoices.slice((page - 1) * INVOICES_PER_PAGE, page * INVOICES_PER_PAGE);
  useEffect(() => setPage(1), [query]);
  useEffect(() => { if (page > pageCount) setPage(pageCount); }, [page, pageCount]);
  const totals = useMemo(() => {
    const subtotal = lines.reduce((sum, line) => sum + (products.find(product => product.id === line.productId)?.price || line.unitPrice || 0) * line.quantity, 0);
    const discount = lines.reduce((sum, line) => sum + line.discount, 0);
    const total = Math.max(0, subtotal - discount);
    return { subtotal, discount, total, balance: total - paid };
  }, [lines, paid, products]);

  const changeLine = (index: number, part: Partial<Line>) => setLines(current => current.map((line, lineIndex) => lineIndex === index ? { ...line, ...part } : line));
  function clearForm() { setCustomerId(""); setLines([{ productId: "", quantity: 1, discount: 0 }]); setPaid(0); setPaymentMethod("Cash"); setNotes(""); }
  function reset() { setOpen(false); setEditing(null); clearForm(); if (location.search) history.replaceState(null, "", location.pathname); }
  function beginEdit(invoice: Invoice) { setEditing(invoice); setCustomerId(invoice.customerId); setLines(invoice.lines.length ? invoice.lines : [{ productId: "", quantity: 1, discount: 0 }]); setPaid(invoice.paid); setPaymentMethod(invoice.paymentMethod); setNotes(invoice.notes); setError(""); }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!customerId) { setError("Select a customer from the search results."); return; }
    const valid = lines.filter(line => line.productId && line.quantity > 0);
    if (!valid.length || valid.length !== lines.length) { setError("Select a product from the search results for every invoice line."); return; }
    const form = new FormData(event.currentTarget);
    form.set("lines", JSON.stringify(valid));
    if (editing) form.set("id", editing.id);
    setSaving(true);
    const result = editing ? await updateInvoice(form) : await createInvoice(form);
    setSaving(false);
    if (result.error || !result.data) { setError(result.error || "Unable to save invoice."); return; }
    const saved: Invoice = { id: result.data.id, number: result.data.order_number, date: result.data.order_date, updatedAt: result.data.updated_at, customerId: result.data.customer_id, customer: customer?.name || "", total: Number(result.data.total), paid: Number(result.data.amount_paid), balance: Number(result.data.balance_due), status: result.data.status, paymentMethod: result.data.payment_method, notes: result.data.notes || "", lines: valid.map(line => { const product = products.find(item => item.id === line.productId); return { ...line, name: product?.name, unitPrice: product?.price }; }) };
    setInvoices(current => editing ? current.map(invoice => invoice.id === saved.id ? saved : invoice) : [saved, ...current]);
    setError(""); if (!editing) draft.clearDraft(); reset();
  }

  async function remove() {
    if (!removing) return;
    const result = await deleteInvoice(removing.id);
    if (result.error) { setError(result.error); setRemoving(null); return; }
    const numbers = new Map<string, string>(result.numbers.map((item: any) => [item.id, item.order_number]));
    setInvoices(current => current.filter(invoice => invoice.id !== removing.id).map(invoice => ({ ...invoice, number: numbers.get(invoice.id) || invoice.number })));
    setRemoving(null);
  }

  return <>
    <div className="product-actions"><button className="primary" onClick={() => setOpen(true)}><Icon name="plus" size={18}/>Create invoice</button></div>
    <div className="data-toolbar">
      <label className="local-search invoice-search"><Icon name="search" size={17}/><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search by business name" aria-label="Search invoices by business name"/></label>
      <span>{filteredInvoices.length} of {invoices.length} invoices</span>
    </div>
    {error && <p className="inventory-error">{error}</p>}
    <section className="card data-card customer-table"><div className="table-wrap"><table><thead><tr><th>Invoice</th><th>Business name</th><th>Date</th><th>Total</th><th>Amount paid</th><th>Balance due</th><th>Payment method</th><th>Status</th><th/></tr></thead><tbody>
      {paginatedInvoices.map(invoice => <tr key={invoice.id}><td><button className="invoice-number-button" onClick={() => setViewing(invoice)}>{invoice.number}</button></td><td>{invoice.customer}</td><td>{displayDate(invoice.date)} <span className="invoice-time">{displayBahrainTime(invoice.updatedAt)}</span></td><td><b>{money(invoice.total)}</b></td><td>{money(invoice.paid)}</td><td><b>{money(invoice.balance)}</b></td><td><span className="payment-method">{invoice.paymentMethod}</span></td><td><span className={`customer-status ${invoice.balance <= 0 ? "active" : "inactive"}`}>{invoice.balance <= 0 ? "Paid" : "Due"}</span></td><td><div className="row-actions"><button className="view-invoice" onClick={() => setViewing(invoice)} title="View invoice">View</button><button className="edit-product" onClick={() => beginEdit(invoice)} title="Edit invoice"><Icon name="edit" size={17}/></button><button className="delete-product" onClick={() => setRemoving(invoice)} title="Delete invoice"><Icon name="trash" size={17}/></button></div></td></tr>)}
      {!filteredInvoices.length && <tr><td colSpan={9} className="empty-products">{query ? `No invoices found for “${query}”.` : "No invoices yet."}</td></tr>}
    </tbody></table></div></section>
    {filteredInvoices.length > 0 && <nav className="invoice-pagination" aria-label="Invoice pages"><span>Showing {(page - 1) * INVOICES_PER_PAGE + 1}–{Math.min(page * INVOICES_PER_PAGE, filteredInvoices.length)} of {filteredInvoices.length}</span><div><button className="secondary" disabled={page === 1} onClick={() => setPage(current => current - 1)}>Previous</button><b>Page {page} of {pageCount}</b><button className="secondary" disabled={page === pageCount} onClick={() => setPage(current => current + 1)}>Next</button></div></nav>}

    {(open || editing) && <div className="modal-backdrop invoice-backdrop"><form ref={!editing ? draft.formRef : undefined} className="modal invoice-modal" onSubmit={save} onInput={!editing ? draft.onInput : undefined}><button type="button" className="modal-close" onClick={reset}>×</button><span className="eyebrow dark">Sales</span><h2>{editing ? `Edit ${editing.number}` : "Create invoice"}</h2>{!editing && <><DraftHint hasDraft={draft.hasDraft}/><input type="hidden" name="lines" value={JSON.stringify(lines)}/></>}<div className="invoice-top"><label>Customer *<CustomerPicker customers={customers} value={customerId} onChange={setCustomerId}/><input type="hidden" name="customer_id" value={customerId}/></label><div className="customer-preview"><b>{customer?.name || "Customer details"}</b><span>{customer?.address || "Select a customer"}</span><span>{customer?.email}</span><span>{customer?.phone}</span></div></div><div className="invoice-lines"><div className="invoice-line headings"><b>Product</b><b>Qty</b><b>Unit price</b><b>Discount</b><b>Total</b><i/></div>{lines.map((line, index) => { const product = products.find(item => item.id === line.productId); const price = product?.price || line.unitPrice || 0; const lineTotal = Math.max(0, price * line.quantity - line.discount); return <div className="invoice-line" key={index}><ProductPicker products={products} value={line.productId} onChange={productId => changeLine(index, { productId })}/><input type="number" min="1" value={line.quantity} onChange={event => changeLine(index, { quantity: Number(event.target.value) })}/><span>{money(price)}</span><input type="number" min="0" step="0.001" value={line.discount} onChange={event => changeLine(index, { discount: Number(event.target.value) })}/><b>{money(lineTotal)}</b><button type="button" onClick={() => setLines(current => current.filter((_, lineIndex) => lineIndex !== index))}>×</button></div>})}<button type="button" className="secondary add-line" onClick={() => setLines(current => [...current, { productId: "", quantity: 1, discount: 0 }])}>+ Add line</button></div><div className="invoice-bottom"><div className="invoice-notes"><label>Payment method *<select name="payment_method" required value={paymentMethod} onChange={event => setPaymentMethod(event.target.value as PaymentMethod)}><option>Cash</option><option>BenefitPay</option><option>Cheque</option></select></label><label>Notes<textarea name="notes" value={notes} onChange={event => setNotes(event.target.value)}/></label></div><div className="invoice-totals"><span>Subtotal <b>{money(totals.subtotal)}</b></span><span>Discount <b>{money(totals.discount)}</b></span><span>Total <b>{money(totals.total)}</b></span><label>Amount paid<input name="amount_paid" type="number" min="0" step="0.001" value={paid} onChange={event => setPaid(Number(event.target.value))}/></label><strong>Balance due <b>{money(totals.balance)}</b></strong></div></div><div className="modal-actions">{!editing && <button type="button" className="secondary" onClick={()=>{draft.clearDraft();clearForm();}}>Discard draft</button>}<button type="button" className="secondary" onClick={()=>{if(!editing)draft.saveDraft();reset();}}>{editing ? "Cancel" : "Save & close"}</button><button className="primary" disabled={saving}>{saving ? "Saving…" : editing ? "Save changes" : "Create invoice"}</button></div></form></div>}

    {viewing && <InvoicePreview invoice={viewing} customer={customers.find(item => item.id === viewing.customerId)} products={products} business={business} onClose={() => setViewing(null)}/>}
    {removing && <div className="modal-backdrop" onMouseDown={event => event.target === event.currentTarget && setRemoving(null)}><section className="modal confirmation-modal"><button className="modal-close" onClick={() => setRemoving(null)}>×</button><div className="danger-icon"><Icon name="trash" size={24}/></div><h2>Delete invoice?</h2><p>Are you sure you want to delete <strong>{removing.number}</strong>? Remaining invoice numbers will be updated automatically.</p><div className="modal-actions"><button className="secondary" onClick={() => setRemoving(null)}>Cancel</button><button className="danger-button" onClick={remove}>Yes, delete invoice</button></div></section></div>}
  </>;
}

function CustomerPicker({ customers, value, onChange }: { customers: Customer[]; value: string; onChange: (id: string) => void }) {
  const selected = customers.find(customer => customer.id === value);
  const [query, setQuery] = useState(selected?.name || "");
  const [expanded, setExpanded] = useState(false);
  useEffect(() => setQuery(selected?.name || ""), [selected?.name]);
  const term = query.trim().toLocaleLowerCase();
  const matches = customers.filter(customer => [customer.name, customer.email, customer.phone].some(field => field?.toLocaleLowerCase().includes(term)));
  return <div className="customer-picker" onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) { setExpanded(false); setQuery(selected?.name || ""); } }}>
    <Icon name="search" size={17}/>
    <input value={query} placeholder="Search customers…" autoComplete="off" aria-label="Search and select customer" aria-expanded={expanded} onFocus={() => setExpanded(true)} onChange={event => { setQuery(event.target.value); setExpanded(true); if (selected?.name !== event.target.value) onChange(""); }}/>
    {expanded && <div className="product-picker-menu">{matches.map(customer => <button type="button" key={customer.id} onMouseDown={event => event.preventDefault()} onClick={() => { onChange(customer.id); setQuery(customer.name); setExpanded(false); }}><span>{customer.name}</span><small>{[customer.email, customer.phone].filter(Boolean).join(" · ") || "No contact details"}</small></button>)}{!matches.length && <p>No customers found.</p>}</div>}
  </div>;
}

function ProductPicker({ products, value, onChange }: { products: Product[]; value: string; onChange: (id: string) => void }) {
  const selected = products.find(product => product.id === value);
  const [query, setQuery] = useState(selected?.name || "");
  const [expanded, setExpanded] = useState(false);
  const matches = products.filter(product => product.name.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
  return <div className="product-picker" onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) { setExpanded(false); setQuery(selected?.name || ""); } }}>
    <Icon name="search" size={15}/><input required value={query} placeholder="Search products…" autoComplete="off" aria-label="Search and select product" aria-expanded={expanded} onFocus={() => setExpanded(true)} onChange={event => { setQuery(event.target.value); setExpanded(true); if (selected?.name !== event.target.value) onChange(""); }}/>
    {expanded && <div className="product-picker-menu">{matches.map(product => <button type="button" key={product.id} onMouseDown={event => event.preventDefault()} onClick={() => { onChange(product.id); setQuery(product.name); setExpanded(false); }}><span>{product.name}</span><small>{money(product.price)} · {product.stock} in stock</small></button>)}{!matches.length && <p>No products found.</p>}</div>}
  </div>;
}

function InvoicePreview({ invoice, customer, products, business, onClose }: { invoice: Invoice; customer?: Customer; products: Product[]; business: Business; onClose: () => void }) {
  const invoiceRef = useRef<HTMLElement>(null);
  const [downloading, setDownloading] = useState(false);
  const rows = invoice.lines.map(line => { const product = products.find(item => item.id === line.productId); const unitPrice = line.unitPrice ?? product?.price ?? 0; return { name: line.name || product?.name || "Item", quantity: line.quantity, unitPrice, discount: line.discount, total: Math.max(0, unitPrice * line.quantity - line.discount) }; });
  const subtotal = rows.reduce((sum, row) => sum + row.unitPrice * row.quantity, 0);
  const discount = rows.reduce((sum, row) => sum + row.discount, 0);
  async function downloadPdf() {
    if (!invoiceRef.current || downloading) return;
    setDownloading(true);
    try {
      const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import("html2canvas"), import("jspdf")]);
      const canvas = await html2canvas(invoiceRef.current, { backgroundColor: "#ffffff", scale: 2, useCORS: true, logging: false });
      const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const imageHeight = canvas.height * pageWidth / canvas.width;
      const image = canvas.toDataURL("image/jpeg", 0.96);
      let offset = 0;
      pdf.addImage(image, "JPEG", 0, offset, pageWidth, imageHeight);
      while (imageHeight + offset > pageHeight) {
        offset -= pageHeight;
        pdf.addPage();
        pdf.addImage(image, "JPEG", 0, offset, pageWidth, imageHeight);
      }
      const filename = `${invoice.number}-${invoice.customer}`.replace(/[^\w-]+/g, "-");
      pdf.save(`${filename}.pdf`);
    } finally {
      setDownloading(false);
    }
  }
  return <div className="modal-backdrop invoice-preview-backdrop" onMouseDown={event => event.target === event.currentTarget && onClose()}><section className="invoice-preview-shell"><div className="invoice-preview-actions"><button className="invoice-close-action" onClick={onClose}><Icon name="close" size={17}/>Close</button><button className="primary" onClick={() => window.print()}><Icon name="print" size={17}/>Print invoice</button><button className="secondary" onClick={downloadPdf} disabled={downloading}><Icon name="download" size={17}/>{downloading ? "Preparing PDF…" : "Download PDF"}</button></div><article ref={invoiceRef} className="printable-invoice">
    <header className="print-invoice-header"><div className="print-business-identity">{business.logoUrl ? <img className="print-business-logo" src={business.logoUrl} alt={`${business.name} logo`} crossOrigin="anonymous"/> : <span className="print-brand-mark">{business.name.charAt(0).toLocaleUpperCase() || "M"}</span>}<div><strong>{business.name}</strong>{business.commercialRegistration && <span>CR No. {business.commercialRegistration}</span>}{business.address && <span>{business.address}</span>}<div className="print-business-contact">{business.email && <span>{business.email}</span>}{business.phone && <span>{business.phone}</span>}{business.website && <a href={business.website} target="_blank" rel="noreferrer">{business.website.replace(/^https?:\/\/(www\.)?|\/$/g, "")}</a>}</div></div></div><div className="print-invoice-title"><h2>INVOICE</h2><span>{invoice.number}</span></div></header>
    <section className="print-invoice-meta"><div><small>BILL TO</small><b>{invoice.customer}</b>{customer?.address && <span>{customer.address}</span>}{customer?.email && <span>{customer.email}</span>}{customer?.phone && <span>{customer.phone}</span>}</div><div><span><small>INVOICE DATE / UPDATED TIME</small><b>{displayDate(invoice.date)} · {displayBahrainTime(invoice.updatedAt)}</b><em>Bahrain time</em></span><span><small>PAYMENT METHOD</small><b>{invoice.paymentMethod}</b></span><span><small>STATUS</small><b className={invoice.balance <= 0 ? "paid-text" : "due-text"}>{invoice.balance <= 0 ? "PAID" : "PAYMENT DUE"}</b></span></div></section>
    <table className="print-invoice-table"><thead><tr><th>Description</th><th>Qty</th><th>Unit price</th><th>Discount</th><th>Amount</th></tr></thead><tbody>{rows.map((row, index) => <tr key={`${row.name}-${index}`}><td>{row.name}</td><td>{row.quantity}</td><td>{money(row.unitPrice)}</td><td>{money(row.discount)}</td><td>{money(row.total)}</td></tr>)}</tbody></table>
    <section className="print-invoice-footer"><div>{invoice.notes && <><small>NOTES</small><p>{invoice.notes}</p></>}<p className="thank-you">Thank you for your business.</p></div><div className="print-totals"><span>Subtotal <b>{money(subtotal)}</b></span>{discount > 0 && <span>Discount <b>− {money(discount)}</b></span>}<strong>Total <b>{money(invoice.total)}</b></strong><span>Amount paid <b>{money(invoice.paid)}</b></span><strong className="balance-row">Balance due <b>{money(invoice.balance)}</b></strong></div></section>
  </article></section></div>;
}
