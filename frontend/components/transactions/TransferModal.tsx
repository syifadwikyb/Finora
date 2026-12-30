"use client";

import { useEffect, useState } from "react";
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
    "w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 text-xs";
const labelClass = "block font-semibold text-slate-700 dark:text-slate-300 mb-1 text-xs";

export default function TransferModal({
    isOpen,
    onClose,
    initialData,
    accounts,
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
            setFromId(initialData.from_account_id ? String(initialData.from_account_id) : "");
            setToId(initialData.to_account_id ? String(initialData.to_account_id) : "");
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

    if (!isOpen) return null;

    const fromAccount = accounts.find((a) => String(a.id) === fromId);
    const toAccount = accounts.find((a) => String(a.id) === toId);
    const restoredAmount =
        initialData && String(initialData.from_account_id) === fromId
            ? Number(initialData.amount)
            : 0;
    const available = Number(fromAccount?.current_balance || 0) + restoredAmount;
    const amount = Number(amountDigits || 0);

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
                    ? "Pilih akun asal dan akun tujuan terlebih dahulu."
                    : "Please select source and destination accounts."
            );
            return;
        }
        if (fromId === toId) {
            setError(
                isId
                    ? "Akun asal dan tujuan tidak boleh sama."
                    : "Source and destination accounts must be different."
            );
            return;
        }
        if (amount <= 0) {
            setError(isId ? "Nominal harus lebih besar dari 0." : "Amount must be greater than 0.");
            return;
        }

        try {
            await onSubmit({
                from_account_id: Number(fromId),
                to_account_id: Number(toId),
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
                                ? "Pindahkan uang antar akun, contoh BRI ke SeaBank"
                                : "Move funds between accounts, e.g. BRI to SeaBank"}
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

                    {/* From Account */}
                    <div>
                        <label className={labelClass}>{isId ? "Dari Akun / Dompet *" : "From Account *"}</label>
                        <select value={fromId} onChange={(e) => setFromId(e.target.value)} className={fieldClass}>
                            <option value="">{isId ? "-- Pilih akun asal --" : "-- Select source account --"}</option>
                            {accounts
                                .filter((a) => String(a.id) !== toId)
                                .map((a) => (
                                    <option key={a.id} value={a.id}>
                                        {a.name} · {formatCurrency(Number(a.current_balance || 0))}
                                    </option>
                                ))}
                        </select>
                        {fromAccount && (
                            <p className="mt-1 text-[11px] text-slate-500">
                                {isId ? "Tersedia:" : "Available:"}{" "}
                                <span className="font-semibold text-amber-600 dark:text-amber-400">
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
                            aria-label={isId ? "Tukar akun asal dan tujuan" : "Swap accounts"}
                            title={isId ? "Tukar" : "Swap"}
                            className="p-2 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 hover:text-amber-600 hover:border-amber-300 transition-colors cursor-pointer"
                        >
                            <ArrowUpDown className="w-4 h-4" />
                        </button>
                    </div>

                    {/* To Account */}
                    <div>
                        <label className={labelClass}>{isId ? "Ke Akun / Dompet *" : "To Account *"}</label>
                        <select value={toId} onChange={(e) => setToId(e.target.value)} className={fieldClass}>
                            <option value="">{isId ? "-- Pilih akun tujuan --" : "-- Select destination account --"}</option>
                            {accounts
                                .filter((a) => String(a.id) !== fromId)
                                .map((a) => (
                                    <option key={a.id} value={a.id}>
                                        {a.name} · {formatCurrency(Number(a.current_balance || 0))}
                                    </option>
                                ))}
                        </select>
                    </div>

                    {/* Preview */}
                    {fromAccount && toAccount && (
                        <div className="flex items-center justify-center gap-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/50 px-3 py-2 text-xs font-semibold text-amber-700 dark:text-amber-300">
                            <span className="truncate">{fromAccount.name}</span>
                            <ArrowRight className="w-4 h-4 shrink-0" />
                            <span className="truncate">{toAccount.name}</span>
                        </div>
                    )}

                    {/* Amount */}
                    <div>
                        <div className="flex items-center justify-between">
                            <label className={labelClass}>{t("common.amount")} (Rp) *</label>
                            {fromAccount && available > 0 && (
                                <button
                                    type="button"
                                    onClick={() => setAmountDigits(String(Math.floor(available)))}
                                    className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 hover:underline cursor-pointer mb-1"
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
                                placeholder={isId ? "Contoh: Transfer ke SeaBank" : "e.g. Transfer to SeaBank"}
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
                            className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-semibold transition-colors disabled:opacity-50 cursor-pointer"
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
