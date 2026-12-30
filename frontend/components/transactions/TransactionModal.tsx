"use client";

import { Account, Category, Transaction } from "@/lib/api";
import TransactionForm from "./TransactionForm";
import { useSettings } from "@/lib/settingsContext";
import { X } from "lucide-react";

interface TransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialData?: Transaction | null;
  prefillData?: {
    title?: string;
    amount?: number;
    type?: "income" | "expense";
    transaction_date?: string;
  } | null;
  defaultType?: "income" | "expense";
  categories: Category[];
  accounts?: Account[];
  onSubmit: (formData: any) => Promise<void>;
  loading: boolean;
}

export default function TransactionModal({
  isOpen,
  onClose,
  initialData,
  prefillData,
  defaultType = "expense",
  categories,
  accounts = [],
  onSubmit,
  loading,
}: TransactionModalProps) {
  const { t, appMode } = useSettings();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full max-w-lg rounded-2xl p-6 shadow-2xl animate-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800 mb-4">
          <div>
            <h3 className="font-semibold text-lg text-slate-900 dark:text-white">
              {initialData ? t("tx.editTitle") : t("tx.recordTitle")}
            </h3>
            <p className="text-xs text-slate-500">
              {appMode === "flexible" ? t("tx.subtitleFlexible") : t("tx.subtitleEnvelope")}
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

        <TransactionForm
          initialData={initialData}
          prefillData={prefillData}
          defaultType={defaultType}
          categories={categories}
          accounts={accounts}
          onSubmit={onSubmit}
          onCancel={onClose}
          loading={loading}
        />
      </div>
    </div>
  );
}