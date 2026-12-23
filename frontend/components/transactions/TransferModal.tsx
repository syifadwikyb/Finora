"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertCircle, ArrowRight, ArrowUpDown, X } from "lucide-react";
import { Account, Category, Transfer } from "@/lib/api";
import { formatCurrency } from "@/lib/utils";
import { useSettings } from "@/lib/settingsContext";

interface TransferModalProps {
    isOpen: boolean;
    onClose: () => void;
    initialData?: Transfer | null;
    accounts: Account[];
    categories: Category[];
    onSubmit: (formData: any) => Promise<void>;
    loading: boolean;
}

const localToday = () => {
    const d = new Date();
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 10);
};

const fieldClass =
    "w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 text-xs";
const labelClass = "block font-semibold text-slate-700 dark:text-slate-300 mb-1 text-xs";

export default function TransferModal({
    isOpen,
    onClose,
    initialData,
    accounts,
    categories,
    onSubmit,
    loading,
}: TransferModalProps) {
    const { language, t } = useSettings();
    const isId = language === "id";

    const [fromId, setFromId] = useState("");
    const [toId, setToId] = useState("");
    const [amountDigits, setAmountDigits] = useState("");
    const [date, setDate] = useState(localToday());
    const [note, setNote] = useState("");
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!isOpen) return;
        setError(null);
        if (initialData) {
            setFromId(initialData.from_category_id ? String(initialData.from_category_id) : "");
            setToId(initialData.to_category_id ? String(initialData.to_category_id) : "");
            setAmountDigits(String(Math.round(Number(initialData.amount))));
            setDate(String(initialData.transfer_date).slice(0, 10));
            setNote(initialData.note || "");
        } else {
            setFromId("");
            setToId("");
            setAmountDigits("");
            setDate(localToday());
            setNote("");
        }
    }, [isOpen, initialData]);

    const accountNameOf = (c?: Category) => {
        if (!c) return "";
        return (
            accounts.find((a) => a.id === c.account_id)?.name ||
            c.account?.name ||
            (isId ? "Tanpa akun" : "No account")
        );
    };

    const groups = useMemo(() => {
        const map = new Map<string, Category[]>();
        categories.forEach((c) => {
            const label =
                accounts.find((a) => a.id === c.account_id)?.name ||
                c.account?.name ||
                (isId ? "Tanpa akun" : "No account");
            map.set(label, [...(map.get(label) || []), c]);
        });
        return Array.from(map.entries());
    }, [accounts, categories, isId]);

    if (!isOpen) return null;

    const fromCategory = categories.find((c) => String(c.id) === fromId);
    const toCategory = categories.find((c) => String(c.id) === toId);
    const restoredAmount =
        initialData && String(initialData.from_category_id) === fromId
            ? Number(initialData.amount)
            : 0;
    const available = Number(fromCategory?.current_balance || 0) + restoredAmount;
    const amount = Number(amountDigits || 0);

    const renderOptions = (excludeId: string) =>
        groups.map(([label, list]) => {
            const items = list.filter((c) => String(c.id) !== excludeId);
            if (items.length === 0) return null;
            return (
                <optgroup key={label} label={label}>
                    {items.map((c) => (
                        <option key={c.id} value={c.id}>
                            {c.name} · {formatCurrency(Number(c.current_balance || 0))}
                        </option>
                    ))}
                </optgroup>
            );
        });

    const handleSwap = () => {
        setFromId(toId);
        setToId(fromId);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        if (!fromId || !toId) {
            setError(
                isId
                    ? "Pilih kategori asal dan kategori tujuan terlebih dahulu."
                    : "Please choose where the money comes from and where it goes."
            );
            return;
        }
        if (fromId === toId) {
            setError(
                isId
                    ? "Sumber dan tujuan tidak boleh sama."
                    : "Source and destination must be different."
            );
            return;
        }
        if (amount <= 0) {
            setError(isId ? "Nominal harus lebih besar dari 0." : "Amount must be greater than 0.");
            return;
        }
        if (amount > available) {
            setError(
                isId
                    ? `Saldo di "${fromCategory?.name}" tidak cukup. Tersedia: ${formatCurrency(available)}.`
                    : `Insufficient balance in "${fromCategory?.name}". Available: ${formatCurrency(available)}.`
            );
            return;
        }

        try {
            await onSubmit({
                from_category_id: Number(fromId),
                to_category_id: Number(toId),
                amount,
                note: note.trim() || undefined,
                transfer_date: date,
            });
        } catch (err: any) {
            setError(err.message || (isId ? "Gagal memindahkan dana." : "Failed to move money."));
        }
    };

    return (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full max-w-lg rounded-2xl p-6 shadow-2xl animate-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
                <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800 mb-4">
                    <div>
                        <h3 className="font-semibold text-lg text-slate-900 dark:text-white">
                            {initialData
                                ? (isId ? "Ubah Pindah Dana" : "Edit Move")
                                : (isId ? "Pindah Dana" : "Move Money")}
                        </h3>
                        <p className="text-xs text-slate-500">
                            {isId
                                ? "Pindahkan dana antar kategori atau rekening, misal dari dompet ke bank"
                                : "Move funds between accounts, e.g. from your wallet to your bank"}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label={t("common.close")}
                        className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4 text-xs">
                    {error && (
                        <div className="flex items-start gap-2 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 p-3 rounded-xl">
                            <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 mt-0.5 shrink-0" />
                            <p className="text-xs text-rose-600 dark:text-rose-400 font-medium leading-relaxed">{error}</p>
                        </div>
                    )}

                    {/* From */}
                    <div>
                        <label className={labelClass}>{isId ? "Dari *" : "From *"}</label>
                        <select value={fromId} onChange={(e) => setFromId(e.target.value)} className={fieldClass}>
                            <option value="">{isId ? "-- Pilih kategori asal --" : "-- Select source category --"}</option>
                            {renderOptions(toId)}
                        </select>
                        {fromCategory && (
                            <p className="mt-1 text-[11px] text-slate-500">
                                {isId ? "Tersedia:" : "Available:"}{" "}
                                <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                                    {formatCurrency(available)}
                                </span>
                            </p>
                        )}
                    </div>

                    {/* Swap */}
                    <div className="flex justify-center -my-1">
                        <button
                            type="button"
                            onClick={handleSwap}
                            aria-label={isId ? "Tukar asal dan tujuan" : "Swap source and destination"}
                            title={isId ? "Tukar" : "Swap"}
                            className="p-2 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 hover:text-emerald-600 hover:border-emerald-300 transition-colors cursor-pointer"
                        >
                            <ArrowUpDown className="w-4 h-4" />
                        </button>
                    </div>

                    {/* To */}
                    <div>
                        <label className={labelClass}>{isId ? "Ke *" : "To *"}</label>
                        <select value={toId} onChange={(e) => setToId(e.target.value)} className={fieldClass}>
                            <option value="">{isId ? "-- Pilih kategori tujuan --" : "-- Select destination category --"}</option>
                            {renderOptions(fromId)}
                        </select>
                    </div>

                    {/* Preview */}
                    {fromCategory && toCategory && (
                        <div className="flex items-center justify-center gap-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/50 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                            <span className="truncate">{accountNameOf(fromCategory)}</span>
                            <ArrowRight className="w-4 h-4 shrink-0" />
                            <span className="truncate">{accountNameOf(toCategory)}</span>
                        </div>
                    )}

                    {/* Amount */}
                    <div>
                        <div className="flex items-center justify-between">
                            <label className={labelClass}>{t("common.amount")} (Rp) *</label>
                            {fromCategory && available > 0 && (
                                <button
                                    type="button"
                                    onClick={() => setAmountDigits(String(Math.floor(available)))}
                                    className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer mb-1"
                                >
                                    {isId ? "Gunakan semua" : "Use all"}
                                </button>
                            )}
                        </div>
                        <input
                            type="text"
                            inputMode="numeric"
                            placeholder={isId ? "Contoh: 50.000" : "e.g. 50.000"}
                            value={amount ? amount.toLocaleString("id-ID") : ""}
                            onChange={(e) => setAmountDigits(e.target.value.replace(/\D/g, ""))}
                            className={fieldClass}
                            required
                        />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label className={labelClass}>{t("common.date")} *</label>
                            <input
                                type="date"
                                required
                                value={date}
                                onChange={(e) => setDate(e.target.value)}
                                className={fieldClass}
                            />
                        </div>
                        <div>
                            <label className={labelClass}>{t("common.notes")}</label>
                            <input
                                type="text"
                                placeholder={isId ? "Contoh: Setor tunai ke bank" : "e.g. Deposit cash to bank"}
                                value={note}
                                onChange={(e) => setNote(e.target.value)}
                                className={fieldClass}
                            />
                        </div>
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 rounded-xl text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium cursor-pointer"
                        >
                            {t("common.cancel")}
                        </button>
                        <button
                            type="submit"
                            disabled={loading}
                            className="px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold transition-colors disabled:opacity-50 cursor-pointer"
                        >
                            {loading
                                ? t("common.loading")
                                : initialData
                                    ? (isId ? "Perbarui" : "Update Move")
                                    : (isId ? "Pindah Dana" : "Move Money")}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
