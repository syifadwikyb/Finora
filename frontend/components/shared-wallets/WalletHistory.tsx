import { Trash2, Pencil } from "lucide-react";
import { SharedWalletTransaction } from "@/lib/api";
import { formatCurrency, formatDate } from "@/lib/utils";
import { useSettings } from "@/lib/settingsContext";

type Tx = SharedWalletTransaction & { user_name?: string };
type Props = { transactions: Tx[]; currentUserId: string; onDelete: (id: number) => void; onEdit: (tx: Tx) => void };

export default function WalletHistory({ transactions, currentUserId, onDelete, onEdit }: Props) {
    const { t } = useSettings();
    return (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-2">
            <h3 className="font-bold text-sm text-slate-900 dark:text-white">{t("sw.history")}</h3>
            {transactions.length === 0 && <p className="text-xs text-slate-400 py-4 text-center">{t("sw.noHistory")}</p>}
            {transactions.map((tx) => {
                const isMine = tx.user_id === currentUserId;
                const isPlus = tx.type === "contribute" || tx.type === "income";
                return (
                    <div key={tx.id} className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                        <div className="min-w-0">
                            <p className="font-semibold text-xs text-slate-900 dark:text-white truncate">
                                {isMine ? t("sw.me") : tx.user_name || t("sw.member")}
                            </p>
                            <p className="text-[11px] text-slate-500 truncate">{tx.title}</p>
                            <p className="text-[10px] text-slate-400">
                                {formatDate(String(tx.transaction_date))}
                                {isMine && tx.account_name ? ` • ${tx.account_name}` : ""}
                            </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                            <span className={`font-bold text-xs ${isPlus ? "text-emerald-600" : "text-rose-600"}`}>
                                {isPlus ? "+" : "-"}{formatCurrency(tx.amount)}
                            </span>
                            {isMine && (
                                <>
                                    <button onClick={() => onEdit(tx)} aria-label={t("common.edit")} className="p-1 text-slate-400 hover:text-emerald-600 cursor-pointer">
                                        <Pencil className="w-3.5 h-3.5" />
                                    </button>
                                    <button onClick={() => onDelete(tx.id)} aria-label={t("common.delete")} className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer">
                                        <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                </>
                            )}
                        </div>
                    </div>
                );
            })}
        </div>
    );
}