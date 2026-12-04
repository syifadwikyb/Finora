"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, ReceiptText, Tags, User, Users, Landmark, CalendarDays, TreePine } from "lucide-react";
import { useSettings } from "@/lib/settingsContext";

export default function BottomNavbar() {
  const pathname = usePathname();
  const { t } = useSettings();

  const navItems = [
    { label: t("nav.dashboard"), href: "/", icon: LayoutDashboard },
    { label: t("nav.accounts"), href: "/accounts", icon: Landmark },
    { label: t("nav.sharedWallet"), href: "/shared-wallets", icon: Users },
    { label: t("nav.categories"), href: "/categories", icon: Tags },
    { label: t("nav.tree"), href: "/tree", icon: TreePine },
    { label: t("nav.transactions"), href: "/transactions", icon: ReceiptText },
    { label: t("nav.calendar"), href: "/calendar", icon: CalendarDays },
    { label: t("nav.profile"), href: "/profile", icon: User },
  ];

  if (pathname === "/login" || pathname === "/register" || pathname === "/enter-pin") {
    return null;
  }

  return (
    <div className="fixed bottom-4 inset-x-0 z-40 flex justify-center px-2 md:hidden pointer-events-none">
      <nav
        aria-label="Mobile Navigation"
        className="pointer-events-auto flex items-center gap-0.5 p-1.5 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-full border border-slate-200/80 dark:border-slate-800 shadow-xl shadow-slate-900/10 dark:shadow-black/40 max-w-[95vw]"
      >
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-label={item.label}
              aria-current={isActive ? "page" : undefined}
              title={item.label}
              className={`flex items-center justify-center w-8 h-8 min-[360px]:w-9 min-[360px]:h-9 rounded-full transition-all duration-300 select-none ${isActive
                ? "bg-emerald-700 text-white shadow-md shadow-emerald-500/30"
                : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/70 dark:hover:bg-slate-800/60"
                }`}
            >
              <Icon className="w-5 h-5 shrink-0" />
            </Link>
          );
        })}
      </nav>
    </div>
  );
}