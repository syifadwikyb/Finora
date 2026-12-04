import { useState } from "react";
import { ArrowUpRight, ArrowDownLeft, Copy, Check } from "lucide-react";
import { SharedWalletDetail } from "@/lib/api";
import { formatCurrency } from "@/lib/utils";
import { useSettings } from "@/lib/settingsContext";

type Props = { detail: SharedWalletDetail; onAction: (mode: "contribute" | "withdraw") => void };

export default function WalletSummary({ detail, onAction }: Props) {
    const { t } = useSettings();
    const [copied, setCopied] = useState(false);

    const copyCode = () => {
        navigator.clipboard.writeText(detail.invite_code!);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const stats = [
        [t("sw.myContributed"), detail.my_contributed],
        [t("sw.myWithdrawn"), detail.my_withdrawn],
        [t("sw.maxWithdraw"), detail.my_withdrawable],
    ] as const;

    return (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">{detail.name}</h2>
                    <p className="text-2xl font-black text-emerald-700 dark:text-emerald-400">{formatCurrency(detail.balance)}</p>
                </div>
                {detail.invite_code && (
                    <button onClick={copyCode} className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-mono font-bold text-slate-800 dark:text-slate-200 cursor-pointer">
                        {t("sw.code")}: {detail.invite_code}
                        {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                )}
            </div>

            <div className="grid grid-cols-3 gap-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-xs">
                {stats.map(([label, value]) => (
                    <div key={label}>
                        <span className="text-[10px] text-slate-400 block">{label}</span>
                        <span className="font-bold text-slate-900 dark:text-white">{formatCurrency(value)}</span>
                    </div>
                ))}
            </div>

            <div className="grid grid-cols-2 gap-2">
                <button onClick={() => onAction("contribute")} className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-emerald-700 text-white text-xs font-semibold cursor-pointer">
                    <ArrowUpRight className="w-3.5 h-3.5" /> {t("sw.contribute")}
                </button>
                <button onClick={() => onAction("withdraw")} disabled={detail.my_withdrawable <= 0} className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-indigo-600 disabled:opacity-40 text-white text-xs font-semibold cursor-pointer">
                    <ArrowDownLeft className="w-3.5 h-3.5" /> {t("sw.withdraw")}
                </button>
            </div>
        </div>
    );
}