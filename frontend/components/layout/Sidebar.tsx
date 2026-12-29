"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, ReceiptText, Tags, User, Landmark, CalendarDays, TreePine, Users, CalendarRange } from "lucide-react";
import { useSettings } from "@/lib/settingsContext";

export default function Sidebar() {
  const pathname = usePathname();
  const { t, appMode } = useSettings();
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem("finora_sidebar_collapsed") === "1");
    } catch { }
  }, []);

  const toggle = () => {
    const next = !collapsed;
    setCollapsed(next);
    try {
      localStorage.setItem("finora_sidebar_collapsed", next ? "1" : "0");
    } catch { }
  };

  const navItems = [
    { label: t("nav.dashboard"), href: "/", icon: LayoutDashboard },
    { label: t("nav.accounts"), href: "/accounts", icon: Landmark },
    { label: t("nav.sharedWallet"), href: "/shared-wallets", icon: Users },
    { label: t("nav.categories"), href: "/categories", icon: Tags },
    { label: t("nav.tree"), href: "/tree", icon: TreePine },
    { label: t("nav.transactions"), href: "/transactions", icon: ReceiptText },
    { label: t("nav.calendar"), href: "/calendar", icon: CalendarDays },
    { label: t("nav.planning"), href: "/planning", icon: CalendarRange },
    { label: t("nav.profile"), href: "/profile", icon: User },
  ];

  if (pathname === '/login' || pathname === '/register' || pathname === '/enter-pin') return null;

  return (
    <aside
      className={`hidden md:flex flex-col ${collapsed ? "w-[72px]" : "w-64"} border-r border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 h-screen sticky top-0 self-start shrink-0 z-30 overflow-y-auto overflow-x-hidden transition-[width] duration-200`}
    >
      <div className={`h-20 flex items-center border-b border-slate-200/80 dark:border-slate-800 shrink-0 ${collapsed ? "justify-center px-0" : "px-4 gap-3"}`}>
        <button
          type="button"
          onClick={toggle}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="w-10 h-10 shrink-0 rounded-xl bg-emerald-700 flex items-center justify-center text-white font-bold text-xl shadow-md shadow-emerald-500/20 overflow-hidden hover:brightness-110 active:scale-95 transition-all cursor-pointer"
        >
          <img src="/finora_logo.png" alt="Finora Logo" className="w-full h-full object-cover" />
        </button>

        {!collapsed && (
          <div className="min-w-0">
            <h1 className="font-bold text-lg tracking-tight text-slate-900 dark:text-white">Finora</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {appMode === "envelope" ? "Envelope Budgeting" : "Multi-Account Tracker"}
            </p>
          </div>
        )}
      </div>

      <nav className={`flex-1 space-y-1 ${collapsed ? "p-3" : "p-4"}`}>
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              title={collapsed ? item.label : undefined}
              aria-label={item.label}
              className={`flex items-center rounded-lg text-sm font-medium transition-all ${collapsed ? "justify-center w-12 h-12 mx-auto" : "gap-3 px-3 py-2.5"} ${isActive
                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400 font-semibold"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-50 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-800/50"
                }`}
            >
              <Icon className={`w-5 h-5 shrink-0 ${isActive ? "text-emerald-600 dark:text-emerald-400" : "text-slate-400"}`} />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}