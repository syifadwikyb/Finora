"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, ChevronLeft, ChevronRight, RefreshCw, Tags, TreePine } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import Navbar from "@/components/layout/Navbar";
import SegmentedTabs from "@/components/ui/SegmentedTabs";
import FinanceTree from "@/components/tree/FinanceTree";
import { useSettings } from "@/lib/settingsContext";
import { useOnDataChanged } from "@/lib/dataEvents";
import { formatCurrency } from "@/lib/utils";
import { getTree, TreeData } from "@/lib/api";

type Scope = "month" | "year" | "all";

export default function TreePage() {
    const { t, language } = useSettings();
    const { user, loading: authLoading } = useAuth();
    const router = useRouter();

    const now = new Date();
    const [scope, setScope] = useState<Scope>("month");
    const [year, setYear] = useState(now.getFullYear());
    const [month, setMonth] = useState(now.getMonth() + 1);
    const [data, setData] = useState<TreeData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!authLoading && !user) router.replace("/login");
    }, [authLoading, user, router]);

    const load = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const res = await getTree(scope, year, month);
            setData(res.data);
        } catch (err: any) {
            setError(err.message || "Failed to load tree");
        } finally {
            setLoading(false);
        }
    }, [scope, year, month]);

    useEffect(() => {
        if (user && !authLoading) load();
    }, [user, authLoading, load]);

    useOnDataChanged(() => load());

    const shift = (delta: number) => {
        if (scope === "year") {
            setYear((y) => y + delta);
        } else {
            const d = new Date(year, month - 1 + delta, 1);
            setYear(d.getFullYear());
            setMonth(d.getMonth() + 1);
        }
    };

    // Hitung kondisi pohon dari angka
    const tree = useMemo(() => {
        const income = data?.income || 0;
        const expense = data?.expense || 0;
        if (income === 0 && expense === 0) {
            return { stage: "seed" as const, scale: 0.4, rate: 0, tier: "seed", flowers: 0, fruits: 0, fallen: 0 };
        }
        const rate = income > 0 ? (income - expense) / income : -1;
        const stage = rate < 0 ? ("wilted" as const) : ("healthy" as const);
        const scale =
            rate < 0
                ? 0.45 - Math.min(-rate, 1) * 0.1
                : 0.45 + (Math.min(rate, 0.6) / 0.6) * 0.55;
        const tier = rate >= 0.5 ? "great" : rate >= 0.3 ? "good" : rate >= 0.1 ? "fair" : rate >= 0 ? "risky" : "danger";
        return {
            stage,
            scale,
            rate,
            tier,
            flowers: Math.min(8, data?.incomeCount || 0),
            fruits: Math.min(10, Math.floor(income / 1_000_000)),
            fallen: Math.min(12, data?.expenseCount || 0),
        };
    }, [data]);

    const locale = language === "id" ? "id-ID" : "en-US";
    const periodLabel =
        scope === "all"
            ? t("tree.allTime")
            : scope === "year"
                ? String(year)
                : new Date(year, month - 1, 1).toLocaleDateString(locale, { month: "long", year: "numeric" });

    const tierColor: Record<string, string> = {
        seed: "text-slate-500",
        great: "text-emerald-600 dark:text-emerald-400",
        good: "text-emerald-600 dark:text-emerald-400",
        fair: "text-amber-600 dark:text-amber-400",
        risky: "text-orange-600 dark:text-orange-400",
        danger: "text-rose-600 dark:text-rose-400",
    };

    if (authLoading) {
        return (
            <div className="flex-1 flex flex-col items-center justify-center py-24 space-y-3">
                <div className="w-8 h-8 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin" />
                <p className="text-sm font-medium text-slate-500">{t("common.loading")}</p>
            </div>
        );
    }
    if (!user) return null;

    return (
        <div className="flex-1 flex flex-col min-h-screen relative pb-24 md:pb-12">
            <Navbar title={t("tree.title")} subtitle={t("tree.subtitle")} />

            <main className="flex-1 p-4 md:p-8 space-y-6 max-w-screen-2xl w-full mx-auto">
                <SegmentedTabs
                    tabs={[
                        { label: t("nav.categories"), href: "/categories", icon: Tags },
                        { label: t("nav.tree"), href: "/tree", icon: TreePine },
                    ]}
                />
                {/* Pilihan periode */}
                <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
                    {(["month", "year", "all"] as Scope[]).map((s) => (
                        <button
                            key={s}
                            type="button"
                            onClick={() => setScope(s)}
                            className={`py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${scope === s
                                ? "bg-emerald-700 text-white shadow-xs"
                                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                                }`}
                        >
                            {t(`tree.scope_${s}`)}
                        </button>
                    ))}
                </div>

                {/* Navigasi periode */}
                <div className="flex items-center justify-between">
                    {scope === "all" ? (
                        <div className="w-9" />
                    ) : (
                        <button
                            type="button"
                            onClick={() => shift(-1)}
                            aria-label={t("hist.prev")}
                            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                        >
                            <ChevronLeft className="w-5 h-5" />
                        </button>
                    )}
                    <h2 className="text-lg font-bold text-slate-900 dark:text-white capitalize">{periodLabel}</h2>
                    {scope === "all" ? (
                        <div className="w-9" />
                    ) : (
                        <button
                            type="button"
                            onClick={() => shift(1)}
                            aria-label={t("hist.next")}
                            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                        >
                            <ChevronRight className="w-5 h-5" />
                        </button>
                    )}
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
                    <>
                        {/* Pohon */}
                        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-gradient-to-b from-sky-100 to-emerald-50 dark:from-slate-900 dark:to-emerald-950/40 p-4 text-center">
                            <FinanceTree
                                stage={tree.stage}
                                scale={tree.scale}
                                flowers={tree.flowers}
                                fruits={tree.fruits}
                                fallen={tree.fallen}
                            />
                            <p className={`text-base font-extrabold ${tierColor[tree.tier]}`}>{t(`tree.tier_${tree.tier}`)}</p>
                            <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 max-w-xs mx-auto">
                                {t(`tree.msg_${tree.tier}`)}
                            </p>
                        </div>

                        {/* Angka */}
                        <div className="grid grid-cols-2 gap-3">
                            <div className="rounded-2xl p-4 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900">
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                                    {t("hist.income")}
                                </p>
                                <p className="text-base font-extrabold text-emerald-700 dark:text-emerald-300 mt-1">
                                    {formatCurrency(data?.income || 0)}
                                </p>
                                <p className="text-[11px] text-emerald-700/70 dark:text-emerald-300/70">
                                    {data?.incomeCount || 0}x
                                </p>
                            </div>
                            <div className="rounded-2xl p-4 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900">
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-rose-700 dark:text-rose-300">
                                    {t("hist.expense")}
                                </p>
                                <p className="text-base font-extrabold text-rose-700 dark:text-rose-300 mt-1">
                                    {formatCurrency(data?.expense || 0)}
                                </p>
                                <p className="text-[11px] text-rose-700/70 dark:text-rose-300/70">{data?.expenseCount || 0}x</p>
                            </div>
                            <div className="rounded-2xl p-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{t("tree.left")}</p>
                                <p
                                    className={`text-base font-extrabold mt-1 ${(data?.net || 0) < 0 ? "text-rose-600" : "text-slate-900 dark:text-white"
                                        }`}
                                >
                                    {formatCurrency(data?.net || 0)}
                                </p>
                            </div>
                            <div className="rounded-2xl p-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{t("tree.rate")}</p>
                                <p className="text-base font-extrabold mt-1 text-slate-900 dark:text-white">
                                    {tree.stage === "seed" ? "-" : `${Math.round(tree.rate * 100)}%`}
                                </p>
                            </div>
                        </div>

                        {/* Legenda */}
                        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 text-[11px] text-slate-500 space-y-1">
                            <p>🌸 {t("tree.legendFlower")}</p>
                            <p>🍎 {t("tree.legendFruit")}</p>
                            <p>🍂 {t("tree.legendLeaf")}</p>
                        </div>
                    </>
                )}
            </main>
        </div>
    );
}