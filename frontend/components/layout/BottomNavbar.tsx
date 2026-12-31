"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, ReceiptText, Landmark, Tags, User, type LucideIcon } from "lucide-react";
import { useSettings } from "@/lib/settingsContext";

type NavGroup = {
  key: string;
  href: string;
  match: string[];
  icon: LucideIcon;
};

const NAV_GROUPS: NavGroup[] = [
  { key: "nav.home", href: "/", match: ["/"], icon: LayoutDashboard },
  { key: "nav.transactions", href: "/transactions", match: ["/transactions", "/calendar", "/planning"], icon: ReceiptText },
  { key: "nav.wallets", href: "/accounts", match: ["/accounts", "/shared-wallets"], icon: Landmark },
  { key: "nav.categories", href: "/categories", match: ["/categories", "/tree"], icon: Tags },
  { key: "nav.profile", href: "/profile", match: ["/profile"], icon: User },
];

const HIDDEN_ROUTES = ["/login", "/register", "/enter-pin"];

const matches = (pathname: string, base: string) =>
  base === "/" ? pathname === "/" : pathname === base || pathname.startsWith(`${base}/`);

export default function BottomNavbar() {
  const pathname = usePathname();
  const { t } = useSettings();

  if (HIDDEN_ROUTES.includes(pathname)) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] md:hidden">
      <nav
        aria-label="Mobile Navigation"
        className="pointer-events-auto flex w-full max-w-md items-center gap-1 rounded-3xl border border-slate-200/80 bg-white/95 p-1.5 shadow-xl shadow-slate-900/10 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95 dark:shadow-black/40"
      >
        {NAV_GROUPS.map(({ key, href, match, icon: Icon }) => {
          const active = match.some((m) => matches(pathname, m));
          const label = t(key);
          return (
            <Link
              key={key}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`flex h-12 min-w-0 flex-1 select-none flex-col items-center justify-center gap-0.5 rounded-2xl transition-colors duration-200 motion-reduce:transition-none ${active
                ? "bg-emerald-700 text-white shadow-md shadow-emerald-500/30"
                : "text-slate-500 hover:bg-slate-100/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-white"
                }`}
            >
              <Icon className="h-5 w-5 shrink-0" />
              <span className="max-w-full truncate px-1 text-[10px] font-medium leading-none">
                {label}
              </span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}