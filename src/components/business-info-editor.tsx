"use client";

import { FormEvent, useState } from "react";
import { saveBusinessInfo } from "@/app/(app)/business-info/actions";
import { Icon } from "./icons";

type Category = { category: string; subcategory: string };
type Employee = { name: string; role: string };
type Business = { name?: string; commercial_registration?: string; currency?: string; revenue_target?: number; address?: string; email?: string; phone?: string; tax_rate?: number; logo_url?: string; expense_categories?: Category[]; units?: string[]; employees?: Employee[] };

function fileToDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export function BusinessInfoEditor({ initialData }: { initialData: Business | null }) {
  const categories = Array.isArray(initialData?.expense_categories) ? initialData.expense_categories : [];
  const units = Array.isArray(initialData?.units) ? initialData.units : [];
  const [employees, setEmployees] = useState<Employee[]>(Array.isArray(initialData?.employees) ? initialData!.employees : []);
  const [logoUrl, setLogoUrl] = useState(initialData?.logo_url || "");
  const [editingEmployee, setEditingEmployee] = useState<number | null>(null);
  const [saving, setSaving] = useState(false), [message, setMessage] = useState(""), [error, setError] = useState("");
  async function save(event: FormEvent<HTMLFormElement>) { event.preventDefault(); const form = new FormData(event.currentTarget); form.set("expense_categories", JSON.stringify(categories.filter(item => item.category.trim() || item.subcategory.trim()))); form.set("units", JSON.stringify(units.filter(Boolean))); form.set("employees", JSON.stringify(employees.filter(item => item.name.trim() || item.role.trim()))); setSaving(true); const result = await saveBusinessInfo(form); setSaving(false); if (result.error) { setError(result.error); setMessage(""); return; } setEditingEmployee(null); setError(""); setMessage("Business information saved."); }
  return <form onSubmit={save} className="business-info-grid"><section className="card business-panel"><div className="business-panel-head"><div><span className="eyebrow dark">Your business info</span><h2>Company details</h2></div></div><div className="business-fields"><label>Business name *<input name="name" required defaultValue={initialData?.name}/></label><label>Commercial Registration (CR number) *<input name="commercial_registration" required defaultValue={initialData?.commercial_registration}/></label><label>Currency symbol *<input name="currency" required defaultValue={initialData?.currency || "BHD"}/></label><label>Revenue target<input name="revenue_target" type="number" min="0" step="0.001" defaultValue={initialData?.revenue_target || 0}/></label><label>Value Added Tax (VAT) % *<input name="tax_rate" required type="number" min="0" max="100" step="0.001" defaultValue={initialData?.tax_rate ?? 0}/></label><label className="wide-field">Business address<textarea name="address" defaultValue={initialData?.address}/></label><label>Email<input name="email" type="email" defaultValue={initialData?.email}/></label><label>Phone<input name="phone" type="tel" defaultValue={initialData?.phone}/></label><div className="wide-field business-logo-field"><span>Business logo</span><input type="hidden" name="logo_url" value={logoUrl}/><div className="business-logo-upload">{logoUrl ? <img src={logoUrl} alt="Business logo preview"/> : <span className="business-logo-placeholder"><Icon name="business" size={25}/></span>}<div><label className="secondary business-logo-choose">Choose image<input type="file" accept="image/*" onChange={async event => { const file=event.target.files?.[0]; if(!file)return; if(file.size>2_000_000){setError("Please choose a logo smaller than 2 MB.");event.target.value="";return;} try{setLogoUrl(await fileToDataUrl(file));setError("");}catch{setError("The logo image could not be read.");} }}/></label>{logoUrl && <button type="button" className="text-button" onClick={() => setLogoUrl("")}>Remove logo</button>}<small>PNG, JPG, or WebP up to 2 MB.</small></div></div></div></div></section>
  <EditablePanel title="Employees" addLabel="Add employee" onAdd={() => { setEmployees(current => { setEditingEmployee(current.length); return [...current, { name: "", role: "" }]; }); }}><div className="business-list employee-row headings"><b>Name</b><b>Role</b><i/></div>{employees.map((employee, index) => <div className={`business-list employee-row ${editingEmployee === index ? "editing" : ""}`} key={index}>{editingEmployee === index ? <><input aria-label="Employee name" autoFocus value={employee.name} onChange={event => setEmployees(current => current.map((row, i) => i === index ? { ...row, name: event.target.value } : row))}/><input aria-label="Employee role" value={employee.role} onChange={event => setEmployees(current => current.map((row, i) => i === index ? { ...row, role: event.target.value } : row))}/></> : <><span>{employee.name}</span><span>{employee.role}</span></>}<div className="employee-actions">{editingEmployee !== index && <button type="button" className="employee-edit" title={`Edit ${employee.name}`} onClick={() => setEditingEmployee(index)}><Icon name="edit" size={15}/></button>}<button type="button" title={`Delete ${employee.name || "employee"}`} onClick={() => { setEmployees(current => current.filter((_, i) => i !== index)); setEditingEmployee(current => current === index ? null : current !== null && current > index ? current - 1 : current); }}><Icon name="trash" size={15}/></button></div></div>)}</EditablePanel>
  <div className="business-save">{error && <p className="inventory-error">{error}</p>}{message && <p className="save-success">{message}</p>}<button className="primary" disabled={saving}>{saving ? "Saving…" : "Save business info"}</button></div></form>;
}

function EditablePanel({ title, addLabel, onAdd, children }: { title: string; addLabel: string; onAdd: () => void; children: React.ReactNode }) { return <section className="card business-panel"><div className="business-panel-head"><h2>{title}</h2><button type="button" className="secondary" onClick={onAdd}>+ {addLabel}</button></div><div className="business-list-body">{children}</div></section>; }
