"use client";

import { ReactNode } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useSettings } from "@/lib/settingsContext";

interface NavbarProps {
  title?: string;
  subtitle?: string;
  rightSlot?: ReactNode;
}

export default function Navbar({ title, subtitle, rightSlot }: NavbarProps) {
  const { t, hideAmounts, toggleHideAmounts } = useSettings();

  const displayTitle = title || t("dashboard.title");
  const displaySubtitle = subtitle || t("dashboard.subtitle");

  return (
    <header className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 h-20 px-4 md:px-8 flex items-center justify-between gap-2 sticky top-0 z-20 shadow-xs">
      <div className="min-w-0">
        <h1 className="text-xl md:text-2xl font-bold text-slate-900 dark:text-white tracking-tight truncate">{displayTitle}</h1>
        <p className="text-[11px] md:text-sm text-slate-500 dark:text-slate-400 truncate">{displaySubtitle}</p>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {rightSlot}
        <button
          type="button"
          onClick={toggleHideAmounts}
          aria-label={hideAmounts ? t("common.showAmounts") : t("common.hideAmounts")}
          title={hideAmounts ? t("common.showAmounts") : t("common.hideAmounts")}
          className="w-9 h-9 rounded-full border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          {hideAmounts ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>
    </header>
  );
}
