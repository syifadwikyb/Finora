"use client";

import { useMemo } from "react";
import { CategoryTotal } from "@/lib/api";
import { formatCurrency } from "@/lib/utils";

const COLORS = ["#059669", "#0ea5e9", "#f59e0b", "#e11d48", "#8b5cf6", "#14b8a6", "#64748b"];
const MAX_SLICES = 6;

interface CategoryDonutProps {
    items: CategoryTotal[];
    unknownLabel: string;
    otherLabel: string;
    emptyLabel: string;
    totalLabel: string;
}

const compact = (n: number) => {
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}jt`;
    if (n >= 1_000) return `${Math.round(n / 1_000)}rb`;
    return String(n);
};

export default function CategoryDonut({ items, unknownLabel, otherLabel, emptyLabel, totalLabel }: CategoryDonutProps) {
    const { slices, total } = useMemo(() => {
        const clean = items
            .filter((i) => i.total > 0)
            .map((i) => ({ name: i.name || unknownLabel, total: i.total }))
            .sort((a, b) => b.total - a.total);

        // Gabungkan sisanya menjadi "Lainnya"
        let list = clean;
        if (clean.length > MAX_SLICES) {
            const rest = clean.slice(MAX_SLICES).reduce((s, i) => s + i.total, 0);
            list = [...clean.slice(0, MAX_SLICES), { name: otherLabel, total: rest }];
        }

        const sum = list.reduce((s, i) => s + i.total, 0);
        return {
            total: sum,
            slices: list.map((i, idx) => ({ ...i, percent: sum ? (i.total / sum) * 100 : 0, color: COLORS[idx % COLORS.length] })),
        };
    }, [items, unknownLabel, otherLabel]);

    if (total === 0) {
        return <p className="text-xs text-slate-400 py-8 text-center">{emptyLabel}</p>;
    }

    const R = 48;
    const C = 2 * Math.PI * R;
    let offset = 0;

    return (
        <div className="flex flex-col sm:flex-row items-center gap-6">
            <div className="relative w-44 h-44 shrink-0">
                <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
                    <circle cx="60" cy="60" r={R} fill="none" strokeWidth="16" className="stroke-slate-100 dark:stroke-slate-800" />
                    {slices.map((s) => {
                        const len = (s.percent / 100) * C;
                        const circle = (
                            <circle
                                key={s.name}
                                cx="60"
                                cy="60"
                                r={R}
                                fill="none"
                                stroke={s.color}
                                strokeWidth="16"
                                strokeDasharray={`${len} ${C - len}`}
                                strokeDashoffset={-offset}
                            >
                                <title>{`${s.name}: ${formatCurrency(s.total)} (${s.percent.toFixed(1)}%)`}</title>
                            </circle>
                        );
                        offset += len;
                        return circle;
                    })}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <span className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">{totalLabel}</span>
                    <span className="text-base font-extrabold text-slate-900 dark:text-white">{compact(total)}</span>
                </div>
            </div>

            <ul className="flex-1 w-full space-y-2">
                {slices.map((s) => (
                    <li key={s.name} className="flex items-center justify-between gap-3 text-xs">
                        <span className="flex items-center gap-2 min-w-0">
                            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: s.color }} />
                            <span className="truncate text-slate-700 dark:text-slate-200 font-medium">{s.name}</span>
                        </span>
                        <span className="shrink-0 text-slate-500">
                            <span className="font-semibold text-slate-900 dark:text-white">{formatCurrency(s.total)}</span>{" "}
                            ({s.percent.toFixed(1)}%)
                        </span>
                    </li>
                ))}
            </ul>
        </div>
    );
}