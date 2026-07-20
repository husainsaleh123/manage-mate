"use client";

import { FormEvent, useState } from "react";
import { saveSettings } from "@/app/(app)/settings/actions";

type Settings = { name?: string; currency?: string; revenue_target?: number; email?: string };

export function SettingsForm({ initialData }: { initialData: Settings | null }) {
  const [saving, setSaving] = useState(false), [message, setMessage] = useState(""), [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); setSaving(true); setMessage(""); setError(""); const result = await saveSettings(new FormData(event.currentTarget)); setSaving(false); if (result.error) return setError(result.error); setMessage("Settings saved successfully."); }
  return <form className="card settings-card" onSubmit={submit}><h3>Business profile</h3><p>These details appear across your workspace and documents.</p><div className="settings-grid"><label>Business name<input name="name" required defaultValue={initialData?.name || ""}/></label><label>Currency<select name="currency" defaultValue={initialData?.currency || "BHD"}><option value="BHD">BHD — Bahraini Dinar</option><option value="USD">USD — US Dollar</option><option value="AED">AED — UAE Dirham</option><option value="SAR">SAR — Saudi Riyal</option></select></label><label>Owner email<input name="email" type="email" required defaultValue={initialData?.email || ""}/></label><label>Revenue target<input name="revenue_target" type="number" min="0" step="0.001" required defaultValue={initialData?.revenue_target ?? 0}/></label></div><div className="settings-save">{error && <p className="inventory-error">{error}</p>}{message && <p className="save-success" role="status">{message}</p>}<button className="primary" type="submit" disabled={saving}>{saving ? "Saving…" : "Save changes"}</button></div></form>;
}
