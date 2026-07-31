"use client";

import { FormEvent, useState } from "react";
import { changePassword } from "@/app/(app)/settings/actions";
import { Icon } from "./icons";

export function ChangePasswordForm() {
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const password = String(data.get("password") || "");
    const confirmation = String(data.get("password_confirmation") || "");
    if (password !== confirmation) {
      setError("The password confirmation does not match.");
      setMessage("");
      return;
    }
    setSaving(true);
    const result = await changePassword(data);
    setSaving(false);
    if (result.error) {
      setError(result.error);
      setMessage("");
      return;
    }
    form.reset();
    setError("");
    setMessage("Password changed successfully.");
  }

  return <section className="card password-panel">
    <div className="business-panel-head"><div><span className="eyebrow dark">Account security</span><h2>Change password</h2></div></div>
    <p>Choose a new password with at least 8 characters.</p>
    <form onSubmit={submit} className="password-form">
      <label>New password *<span className="password-input"><input name="password" type={showPassword ? "text" : "password"} minLength={8} required autoComplete="new-password"/><button type="button" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? "Hide new password" : "Show new password"} aria-pressed={showPassword}><Icon name={showPassword ? "eyeOff" : "eye"} size={18}/></button></span></label>
      <label>Confirm new password *<span className="password-input"><input name="password_confirmation" type={showConfirmation ? "text" : "password"} minLength={8} required autoComplete="new-password"/><button type="button" onClick={() => setShowConfirmation(value => !value)} aria-label={showConfirmation ? "Hide password confirmation" : "Show password confirmation"} aria-pressed={showConfirmation}><Icon name={showConfirmation ? "eyeOff" : "eye"} size={18}/></button></span></label>
      <div className="password-save">{error && <p className="inventory-error">{error}</p>}{message && <p className="save-success">{message}</p>}<button className="primary" disabled={saving}>{saving ? "Changing…" : "Change password"}</button></div>
    </form>
  </section>;
}
