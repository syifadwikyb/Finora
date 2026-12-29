import { formatCurrency } from "@/lib/utils";
import { ArrowDownRight, ArrowUpRight, LucideIcon, Scale, Wallet } from "lucide-react";

interface SummaryCardProps {
  title: string;
  amount: number;
  type?: "balance" | "income" | "expense" | "count";
  countValue?: number;
  icon?: LucideIcon;
}

export default function SummaryCard({ title, amount, type = "balance", countValue }: SummaryCardProps) {
  let bgColor =
    "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-[var(--card-shadow)]";
  let iconBg = "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400";
  let amountColor = "text-slate-900 dark:text-slate-50";
  let Icon = Wallet;

  if (type === "income") {
    iconBg = "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400";
    amountColor = "text-emerald-700 dark:text-emerald-400";
    Icon = ArrowUpRight;
  } else if (type === "expense") {
    iconBg = "bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400";
    amountColor = "text-rose-600 dark:text-rose-400";
    Icon = ArrowDownRight;
  } else if (type === "count") {
    iconBg = "bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400";
    Icon = Scale;
  }

  return (
    <div className={`p-4 sm:p-5 rounded-2xl border transition-colors ${bgColor}`}>
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
          {title}
        </span>
        <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${iconBg}`}>
          <Icon className="w-4 h-4" />
        </div>
      </div>
      <div className="flex items-baseline justify-between">
        <h2 className={`text-lg sm:text-xl md:text-2xl font-bold tracking-tight tabular-nums ${amountColor}`}>
          {type === "count" ? countValue ?? amount : formatCurrency(amount)}
        </h2>
      </div>
    </div>
  );
}
