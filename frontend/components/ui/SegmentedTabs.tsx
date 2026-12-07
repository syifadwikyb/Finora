"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { LucideIcon } from "lucide-react";

type Tab = { label: string; href: string; icon?: LucideIcon };

export default function SegmentedTabs({ tabs }: { tabs: Tab[] }) {
    const pathname = usePathname();

    return (
        <div className="md:hidden">
            <div
                role="tablist"
                style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}
                className="grid gap-1 rounded-2xl border border-slate-200/80 bg-white/80 p-1 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-900/70"
            >
                {tabs.map(({ label, href, icon: Icon }) => {
                    const active = pathname === href || pathname.startsWith(`${href}/`);
                    return (
                        <Link
                            key={href}
                            href={href}
                            replace
                            scroll={false}
                            role="tab"
                            aria-selected={active}
                            className={`flex h-10 select-none items-center justify-center gap-2 rounded-xl text-sm font-semibold transition-all duration-200 motion-reduce:transition-none ${active
                                    ? "bg-emerald-700 text-white shadow-md shadow-emerald-900/25"
                                    : "text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                                }`}
                        >
                            {Icon && <Icon className="h-4 w-4 shrink-0" />}
                            <span className="truncate">{label}</span>
                        </Link>
                    );
                })}
            </div>
        </div>
    );
}