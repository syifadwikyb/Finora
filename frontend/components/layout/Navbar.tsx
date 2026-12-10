"use client";

import { Eye, EyeOff } from "lucide-react";
import { useSettings } from "@/lib/settingsContext";

interface NavbarProps {
  title?: string;
  subtitle?: string;
}

export default function Navbar({ title, subtitle }: NavbarProps) {
  const { t, appMode, hideAmounts, toggleHideAmounts } = useSettings();

  const displayTitle = title || t("dashboard.title");
  const displaySubtitle = subtitle || t("dashboard.subtitle");

  return (
    <header className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 h-20 px-4 md:px-8 flex items-center justify-between sticky top-0 z-20 shadow-xs">
      <div>
        <h1 className="text-xl md:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">{displayTitle}</h1>
        <p className="text-xs md:text-sm text-slate-500 dark:text-slate-400">{displaySubtitle}</p>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={toggleHideAmounts}
          aria-label={hideAmounts ? t("common.showAmounts") : t("common.hideAmounts")}
          title={hideAmounts ? t("common.showAmounts") : t("common.hideAmounts")}
          className="w-9 h-9 rounded-full border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          {hideAmounts ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-xs font-semibold border border-emerald-100 dark:border-emerald-900">
          <span className="w-2 h-2 rounded-full bg-emerald-700 animate-pulse"></span>
          {appMode === "envelope" ? "Envelope" : "Multi-Acc"}
        </div>
      </div>
    </header>
  );
}
