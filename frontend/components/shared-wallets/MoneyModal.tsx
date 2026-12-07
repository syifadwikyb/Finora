import { useState } from "react";
import { Account } from "@/lib/api";
import { formatCurrency } from "@/lib/utils";
import { useSettings } from "@/lib/settingsContext";
import Modal, { inputClass } from "./Modal";

type Props = {
    mode: "contribute" | "withdraw";
    accounts: Account[];
    maxWithdraw: number;
    initial?: { amount: number; title: string };
    onClose: () => void;
    onSubmit: (data: { account_id: number; amount: number; title: string }) => Promise<void>;
};

export default function MoneyModal({ mode, accounts, maxWithdraw, initial, onClose, onSubmit }: Props) {
    const { t } = useSettings();
    const [accountId, setAccountId] = useState(accounts[0] ? String(accounts[0].id) : "");
    const [amount, setAmount] = useState(initial ? String(Math.round(Number(initial.amount))) : "");
    const [note, setNote] = useState(initial?.title || "");
    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const label = mode === "contribute" ? t("sw.contribute") : t("sw.withdraw");

    const submit = async () => {
        if (!initial && !accountId) return setError(t("sw.errAccount"));
        if (!Number(amount)) return setError(t("tx.errAmount"));
        setSubmitting(true);
        setError("");
        try {
            await onSubmit({ account_id: Number(accountId), amount: Number(amount), title: note.trim() || label });
        } catch (e: any) {
            setError(e.message || t("common.error"));
            setSubmitting(false);
        }
    };

    return (
        <Modal title={label} submitLabel={submitting ? t("common.saving") : t("common.save")} submitting={submitting} onClose={onClose} onSubmit={submit}>
            {error && <p className="text-rose-600 font-medium">{error}</p>}
            {!initial && (
                <select value={accountId} onChange={(e) => setAccountId(e.target.value)} className={inputClass}>
                    {accounts.map((a) => (
                        <option key={a.id} value={a.id}>{a.name} ({formatCurrency(a.current_balance)})</option>
                    ))}
                </select>
            )}
            <input
                inputMode="numeric"
                value={amount.replace(/\B(?=(\d{3})+(?!\d))/g, ".")}
                onChange={(e) => setAmount(e.target.value.replace(/\D/g, "").replace(/^0+/, ""))}
                placeholder={t("common.amount")}
                className={inputClass}
            />
            <input value={note} onChange={(e) => setNote(e.target.value)} placeholder={t("common.notes")} className={inputClass} />
            {mode === "withdraw" && <p className="text-emerald-600">{t("sw.maxWithdraw")}: {formatCurrency(maxWithdraw)}</p>}
        </Modal>
    );
}