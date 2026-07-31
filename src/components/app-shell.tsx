"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Icon, type IconName } from "./icons";
import { PERSIST_SESSION_KEY, TAB_SESSION_KEY } from "./login-form";

const links: { label: string; href: string; icon: IconName }[] = [
  { label: "Dashboard", href: "/dashboard", icon: "dashboard" }, { label: "Products", href: "/products", icon: "box" },
  { label: "Customers", href: "/customers", icon: "users" }, { label: "Suppliers", href: "/suppliers", icon: "supplier" },
  { label: "Orders", href: "/orders", icon: "order" }, { label: "Customer Summary", href: "/customer-summary", icon: "summary" },
  { label: "Financial Reports", href: "/financial-reports", icon: "reports" },
  { label: "Expenses", href: "/expenses", icon: "expense" }, { label: "Equipment", href: "/equipment", icon: "equipment" },
  { label: "To-do", href: "/todos", icon: "todo" },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const path = usePathname(); const [open, setOpen] = useState(false); const [sessionReady, setSessionReady] = useState(false);
  useEffect(() => {
    const activeTab = sessionStorage.getItem(TAB_SESSION_KEY) === "active";
    const remembered = localStorage.getItem(PERSIST_SESSION_KEY) === "true";
    if (activeTab || remembered) { setSessionReady(true); return; }
    fetch("/auth/signout", { method: "POST", credentials: "same-origin" }).finally(() => window.location.replace("/login?closed=true"));
  }, []);
  if (!sessionReady) return <main className="session-check" aria-label="Checking session"><span className="brand-mark">M</span><p>Securing your workspace…</p></main>;
  return <div className="app-shell">
    <aside className={`sidebar ${open ? "open" : ""}`}><div className="brand"><span className="brand-mark">M</span><span>ManageMate</span></div><nav>{links.map(link => <Link key={link.href} href={link.href} onClick={() => setOpen(false)} className={path === link.href ? "active" : ""}><Icon name={link.icon}/><span>{link.label}</span>{path === link.href && <i/>}</Link>)}<Link href="/settings" onClick={() => setOpen(false)} className={path === "/settings" ? "active" : ""}><Icon name="settings"/><span>Settings</span>{path === "/settings" && <i/>}</Link><form action="/auth/signout" method="post" onSubmit={()=>{sessionStorage.removeItem(TAB_SESSION_KEY);localStorage.removeItem(PERSIST_SESSION_KEY);}}><button suppressHydrationWarning><Icon name="logout"/><span>Sign out</span></button></form></nav><div className="sidebar-bottom"><div className="support-card"><span>Need a little help?</span><p>We’re here when you need us.</p><button suppressHydrationWarning>Visit help center</button></div></div></aside>
    {open && <button aria-label="Close navigation" className="mobile-overlay" onClick={() => setOpen(false)}/>}<div className="main"><header className="topbar"><button aria-label="Open navigation" className="menu-button" onClick={() => setOpen(true)}><Icon name="menu"/></button><div className="global-search"><Icon name="search" size={18}/><input placeholder="Search anything…"/><kbd>⌘ K</kbd></div><div className="top-actions"><button className="icon-button" aria-label="Notifications"><Icon name="bell" size={19}/><i/></button><Link className="quick-add" href="/orders?new=true"><Icon name="plus" size={18}/>Quick add</Link><div className="profile"><span>HU</span><div><b>Hussa</b><small>Workspace owner</small></div></div></div></header>{children}</div>
  </div>;
}
