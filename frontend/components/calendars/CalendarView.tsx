"use client";

import { useEffect, useMemo, useState, useCallback } from "react";
import { ChevronLeft, ChevronRight, AlertCircle, RefreshCw, CalendarDays, TrendingUp, TrendingDown, Wallet } from "lucide-react";
import { useSettings } from "@/lib/settingsContext";
import { useOnDataChanged } from "@/lib/dataEvents";
import { formatCurrency } from "@/lib/utils";
import { getMonthlyCalendar, getTransactions, MonthlyCalendar, Transaction } from "@/lib/api";
import CategoryDonut from "@/components/calendars/CategoryDonut";

const pad = (n: number) => String(n).padStart(2, "0");
const compact = (n: number) => {
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}jt`;
    if (n >= 1_000) return `${Math.round(n / 1_000)}rb`;
    return String(n);
};

export default function CalendarView() {
    const { t, language } = useSettings();

    const now = new Date();
    const [year, setYear] = useState(now.getFullYear());
    const [month, setMonth] = useState(now.getMonth() + 1);
    const [data, setData] = useState<MonthlyCalendar | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const [selectedDate, setSelectedDate] = useState<string | null>(null);
    const [dayTx, setDayTx] = useState<Transaction[]>([]);
    const [dayLoading, setDayLoading] = useState(false);
    const [chartType, setChartType] = useState<"expense" | "income">("expense");

    const load = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const res = await getMonthlyCalendar(year, month);
            setData(res.data);
        } catch (err: any) {
            setError(err.message || "Failed to load calendar");
        } finally {
            setLoading(false);
        }
    }, [year, month]);

    const loadDay = useCallback(async (date: string) => {
        setDayLoading(true);
        try {
            const res = await getTransactions({ date });
            setDayTx(res.data || []);
        } catch {
            setDayTx([]);
        } finally {
            setDayLoading(false);
        }
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    useOnDataChanged(() => {
        load();
        if (selectedDate) loadDay(selectedDate);
    });

    const handleSelect = (date: string) => {
        setSelectedDate(date);
        loadDay(date);
    };

    const changeMonth = (delta: number) => {
        const d = new Date(year, month - 1 + delta, 1);
        setYear(d.getFullYear());
        setMonth(d.getMonth() + 1);
        setSelectedDate(null);
        setDayTx([]);
    };

    const byDate = useMemo(() => {
        const map = new Map<string, { income: number; expense: number }>();
        (data?.days || []).forEach((d) => map.set(d.date, d));
        return map;
    }, [data]);

    // Susun grid: awal minggu = Senin
    const cells = useMemo(() => {
        const daysInMonth = new Date(year, month, 0).getDate();
        const firstDow = (new Date(year, month - 1, 1).getDay() + 6) % 7; // Sen=0 ... Min=6
        const list: (number | null)[] = Array(firstDow).fill(null);
        for (let d = 1; d <= daysInMonth; d++) list.push(d);
        while (list.length % 7 !== 0) list.push(null);
        return list;
    }, [year, month]);

    const locale = language === "id" ? "id-ID" : "en-US";
    const monthLabel = new Date(year, month - 1, 1).toLocaleDateString(locale, {
        month: "long",
        year: "numeric",
    });
    const weekdays = useMemo(() => {
        // 5 Jan 2026 adalah hari Senin
        return Array.from({ length: 7 }, (_, i) =>
            new Date(2026, 0, 5 + i).toLocaleDateString(locale, { weekday: "short" })
        );
    }, [locale]);

    const todayStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;

    return (
        <div className="space-y-6">
            {/* Navigasi bulan */}
            <div className="flex items-center justify-between bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs">
                <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 flex items-center justify-center">
                        <CalendarDays className="w-5 h-5" />
                    </div>
                    <div>
                        <h2 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white capitalize">
                            {monthLabel}
                        </h2>
                        <p className="text-[11px] text-slate-400">
                            {language === "id" ? "Klik tanggal pada kalender untuk melihat detail transaksi" : "Tap any date to view transaction details"}
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-1.5">
                    <button
                        type="button"
                        onClick={() => changeMonth(-1)}
                        aria-label={t("hist.prev")}
                        className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                    >
                        <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                        type="button"
                        onClick={() => changeMonth(1)}
                        aria-label={t("hist.next")}
                        className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                    >
                        <ChevronRight className="w-4 h-4" />
                    </button>
                </div>
            </div>

            {/* Ringkasan bulan */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex items-center justify-between">
                    <div>
                        <span className="text-xs text-slate-400 font-medium">{t("hist.income")}</span>
                        <p className="text-lg font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">
                            {formatCurrency(data?.totalIncome || 0)}
                        </p>
                    </div>
                    <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 flex items-center justify-center">
                        <TrendingUp className="w-5 h-5" />
                    </div>
                </div>
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex items-center justify-between">
                    <div>
                        <span className="text-xs text-slate-400 font-medium">{t("hist.expense")}</span>
                        <p className="text-lg font-extrabold text-rose-600 dark:text-rose-400 mt-1">
                            {formatCurrency(data?.totalExpense || 0)}
                        </p>
                    </div>
                    <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 flex items-center justify-center">
                        <TrendingDown className="w-5 h-5" />
                    </div>
                </div>
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex items-center justify-between">
                    <div>
                        <span className="text-xs text-slate-400 font-medium">{t("hist.net")}</span>
                        <p
                            className={`text-lg font-extrabold mt-1 ${(data?.net || 0) < 0 ? "text-rose-600 dark:text-rose-400" : "text-slate-900 dark:text-white"
                                }`}
                        >
                            {formatCurrency(data?.net || 0)}
                        </p>
                    </div>
                    <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 flex items-center justify-center">
                        <Wallet className="w-5 h-5" />
                    </div>
                </div>
            </div>

            {loading ? (
                <div className="flex flex-col items-center justify-center py-16 space-y-3">
                    <div className="w-8 h-8 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin" />
                    <p className="text-sm font-medium text-slate-500">{t("common.loading")}</p>
                </div>
            ) : error ? (
                <div className="p-6 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-center space-y-4 max-w-md mx-auto">
                    <AlertCircle className="w-10 h-10 text-rose-500 mx-auto" />
                    <p className="text-xs text-rose-600 dark:text-rose-300">{error}</p>
                    <button
                        onClick={load}
                        className="inline-flex items-center gap-2 px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-xl cursor-pointer"
                    >
                        <RefreshCw className="w-4 h-4" />
                        {t("common.tryAgain")}
                    </button>
                </div>
            ) : (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-2 sm:p-4 shadow-xs">
                    {/* Nama hari */}
                    <div className="grid grid-cols-7 gap-1 mb-1">
                        {weekdays.map((w) => (
                            <div
                                key={w}
                                className="text-center text-[10px] sm:text-xs font-semibold text-slate-400 py-1"
                            >
                                {w}
                            </div>
                        ))}
                    </div>

                    {/* Tanggal */}
                    <div className="grid grid-cols-7 gap-1">
                        {cells.map((day, i) => {
                            if (day === null) return <div key={`e${i}`} />;
                            const dateStr = `${year}-${pad(month)}-${pad(day)}`;
                            const total = byDate.get(dateStr);
                            const isToday = dateStr === todayStr;
                            const isSelected = dateStr === selectedDate;
                            return (
                                <button
                                    key={dateStr}
                                    type="button"
                                    onClick={() => handleSelect(dateStr)}
                                    className={`min-h-[3.75rem] sm:min-h-[5rem] rounded-xl border p-1 text-left flex flex-col justify-between transition-colors cursor-pointer ${isSelected
                                            ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 ring-1 ring-emerald-500"
                                            : "border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                                        }`}
                                >
                                    <span
                                        className={`text-[11px] sm:text-xs font-bold ${isToday
                                                ? "inline-flex w-5 h-5 items-center justify-center rounded-full bg-emerald-600 text-white"
                                                : "text-slate-700 dark:text-slate-300"
                                            }`}
                                    >
                                        {day}
                                    </span>
                                    {total && (
                                        <span className="space-y-0.5 leading-none">
                                            {total.income > 0 && (
                                                <span className="block text-[9px] sm:text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 truncate">
                                                    +{compact(total.income)}
                                                </span>
                                            )}
                                            {total.expense > 0 && (
                                                <span className="block text-[9px] sm:text-[10px] font-semibold text-rose-600 dark:text-rose-400 truncate">
                                                    -{compact(total.expense)}
                                                </span>
                                            )}
                                        </span>
                                    )}
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* Distribusi per kategori */}
            {!loading && !error && (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs space-y-4">
                    <div className="flex items-center justify-between gap-3">
                        <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                            {t("hist.byCategory")}
                        </h3>
                        <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
                            {(["expense", "income"] as const).map((type) => (
                                <button
                                    key={type}
                                    type="button"
                                    onClick={() => setChartType(type)}
                                    className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${chartType === type
                                            ? type === "expense"
                                                ? "bg-rose-600 text-white"
                                                : "bg-emerald-700 text-white"
                                            : "text-slate-600 dark:text-slate-400"
                                        }`}
                                >
                                    {type === "expense" ? t("hist.expense") : t("hist.income")}
                                </button>
                            ))}
                        </div>
                    </div>

                    <CategoryDonut
                        items={data?.categories?.[chartType] || []}
                        unknownLabel={t("tbl.general")}
                        otherLabel={t("hist.other")}
                        emptyLabel={t("hist.noData")}
                        totalLabel={t("hist.total")}
                    />
                </div>
            )}

            {/* Detail tanggal terpilih */}
            {selectedDate && (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs space-y-3">
                    <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                        {new Date(selectedDate + "T00:00:00").toLocaleDateString(locale, {
                            weekday: "long",
                            day: "numeric",
                            month: "long",
                            year: "numeric",
                        })}
                    </h3>

                    {dayLoading ? (
                        <p className="text-xs text-slate-400">{t("common.loading")}</p>
                    ) : dayTx.length === 0 ? (
                        <p className="text-xs text-slate-400">{t("hist.noTx")}</p>
                    ) : (
                        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                            {dayTx.map((tx) => (
                                <li key={tx.id} className="py-2.5 flex items-center justify-between gap-3">
                                    <div className="min-w-0">
                                        <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                                            {tx.title}
                                        </p>
                                        <p className="text-[11px] text-slate-400 truncate">
                                            {tx.categories?.name || t("tbl.general")}
                                            {tx.account ? ` • ${tx.account.name}` : ""}
                                        </p>
                                    </div>
                                    <span
                                        className={`text-xs font-bold shrink-0 ${tx.type === "income"
                                                ? "text-emerald-600 dark:text-emerald-400"
                                                : "text-rose-600 dark:text-rose-400"
                                            }`}
                                    >
                                        {tx.type === "income" ? "+" : "-"} {formatCurrency(Number(tx.amount))}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            )}
        </div>
    );
}