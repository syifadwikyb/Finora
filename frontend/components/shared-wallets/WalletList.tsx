import { SharedWallet } from "@/lib/api";
import { formatCurrency } from "@/lib/utils";
import { useSettings } from "@/lib/settingsContext";

type Props = { wallets: SharedWallet[]; selectedId: string | null; onSelect: (id: string) => void };

export default function WalletList({ wallets, selectedId, onSelect }: Props) {
    const { t } = useSettings();
    return (
        <div className="space-y-2.5">
            {wallets.map((w) => (
                <button
                    key={w.id}
                    onClick={() => onSelect(w.id)}
                    className={`w-full text-left p-4 rounded-2xl border cursor-pointer ${selectedId === w.id
                            ? "bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-500"
                            : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800"
                        }`}
                >
                    <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-sm text-slate-900 dark:text-white truncate">{w.name}</span>
                        <span className="text-[10px] shrink-0 px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                            {w.member_count || 1} {t("sw.members")}
                        </span>
                    </div>
                    <p className="text-base font-extrabold text-emerald-700 dark:text-emerald-400 mt-1">{formatCurrency(w.balance)}</p>
                </button>
            ))}
        </div>
    );
}