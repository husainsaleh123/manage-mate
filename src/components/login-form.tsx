"use client";

import { useState } from "react";
import { login } from "@/app/login/actions";
import { Icon } from "./icons";

export const TAB_SESSION_KEY = "manage-mate:tab-session";
export const PERSIST_SESSION_KEY = "manage-mate:persist-session";

export function LoginForm({ error }: { error?: string }) {
  const [showPassword, setShowPassword] = useState(false);

  function prepareSession(formData: FormData) {
    const remember = formData.get("remember") === "on";
    sessionStorage.setItem(TAB_SESSION_KEY, "active");
    if (remember) localStorage.setItem(PERSIST_SESSION_KEY, "true");
    else localStorage.removeItem(PERSIST_SESSION_KEY);
  }

  return <form action={login} className="login-card" onSubmit={event => prepareSession(new FormData(event.currentTarget))}>
    <div className="mobile-brand brand"><span className="brand-mark">M</span><span>ManageMate</span></div>
    <span className="eyebrow dark">Private workspace</span><h2>Welcome back</h2><p>Sign in to continue to your business.</p>
    {error && <div className="auth-error" role="alert">{error}</div>}
    <label>Email address<input suppressHydrationWarning name="email" type="email" autoComplete="email" required placeholder="you@company.com"/></label>
    <label>Password<span className="password-input"><input suppressHydrationWarning name="password" type={showPassword ? "text" : "password"} autoComplete="current-password" required/><button suppressHydrationWarning type="button" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword}><Icon name={showPassword ? "eyeOff" : "eye"} size={19}/></button></span></label>
    <div className="form-row"><label className="remember"><input suppressHydrationWarning name="remember" type="checkbox"/>Remember me</label><button suppressHydrationWarning type="button" className="text-button">Forgot password?</button></div>
    <button suppressHydrationWarning className="primary wide">Sign in securely</button>
    <p className="session-note">For your security, you’ll be signed out when this tab is closed unless you select Remember me.</p>
    <p className="access-note">Access is invitation-only. Contact your administrator if you need an account.</p>
  </form>;
}
