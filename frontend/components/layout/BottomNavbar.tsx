"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, ReceiptText, Tags, User, Landmark, CalendarDays, TreePine } from "lucide-react";
import { useSettings } from "@/lib/settingsContext";

export default function BottomNavbar() {
  const pathname = usePathname();
  const { t } = useSettings();

  const navItems = [
    { label: t("nav.dashboard"), href: "/", icon: LayoutDashboard },
    { label: t("nav.accounts"), href: "/accounts", icon: Landmark },
    { label: t("nav.categories"), href: "/categories", icon: Tags },
    { label: t("nav.transactions"), href: "/transactions", icon: ReceiptText },
    { label: t("nav.calendar"), href: "/calendar", icon: CalendarDays },
    { label: t("nav.tree"), href: "/tree", icon: TreePine },
    { label: t("nav.profile"), href: "/profile", icon: User },
  ];

  if (pathname === "/login" || pathname === "/register" || pathname === "/enter-pin") {
    return null;
  }

  return (
    <div className="fixed bottom-4 inset-x-0 z-40 flex justify-center px-2 md:hidden pointer-events-none">
      <nav
        aria-label="Mobile Navigation"
        className="pointer-events-auto flex items-center gap-1 p-1.5 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-full border border-slate-200/80 dark:border-slate-800 shadow-xl shadow-slate-900/10 dark:shadow-black/40 overflow-x-auto max-w-[95vw]"
      >
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-label={item.label}
              className={`flex items-center gap-2 rounded-full transition-all duration-300 select-none ${isActive
                ? "px-4 py-2 bg-emerald-700 text-white shadow-md shadow-emerald-500/30"
                : "px-3 py-2 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/70 dark:hover:bg-slate-800/60"
                }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {isActive && (
                <span className="text-xs font-semibold whitespace-nowrap overflow-hidden max-w-[75px] animate-[fadeIn_0.2s_ease]">
                  {item.label}
                </span>
              )}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}