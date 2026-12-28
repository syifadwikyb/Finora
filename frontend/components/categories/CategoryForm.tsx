"use client";

import { useState, useEffect } from "react";
import { Account, Category } from "@/lib/api";
import { useSettings } from "@/lib/settingsContext";
import { X, Landmark } from "lucide-react";

interface CategoryFormProps {
  isOpen: boolean;
  onClose: () => void;
  initialData?: Category | null;
  accounts: Account[];
  categories?: Category[];
  defaultMode?: "category" | "subcategory";
  onSubmit: (data: { name: string; account_id?: number | null; parent_id?: number | null }) => Promise<void>;
  loading: boolean;
}

export default function CategoryForm({
  isOpen,
  onClose,
  initialData,
  accounts,
  categories = [],
  defaultMode = "category",
  onSubmit,
  loading,
}: CategoryFormProps) {
  const { t, language, appMode } = useSettings();
  const isId = language === "id";
  const [name, setName] = useState("");
  const [accountId, setAccountId] = useState("");
  const [parentId, setParentId] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (initialData) {
      setName(initialData.name);
      setAccountId(initialData.account_id ? String(initialData.account_id) : "");
      setParentId(initialData.parent_id ? String(initialData.parent_id) : "");
    } else {
      setName("");
      setAccountId("");
      setParentId("");
    }
    setErrorMsg("");
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  const parentOptions = categories.filter(
    (c) => !c.parent_id && (!initialData || c.id !== initialData.id)
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (!name.trim()) {
      setErrorMsg(t("categories.errNameRequired"));
      return;
    }

    if (!initialData && defaultMode === "subcategory" && !parentId) {
      setErrorMsg(isId ? "Pilih kategori induk terlebih dahulu." : "Please select a parent category first.");
      return;
    }

    try {
      await onSubmit({
        name: name.trim(),
        account_id: accountId ? Number(accountId) : null,
        parent_id: parentId ? Number(parentId) : null,
      });
    } catch (err: any) {
      setErrorMsg(err.message || t("categories.errSave"));
    }
  };

  const fieldClass =
    "w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500";

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full max-w-md rounded-2xl p-6 shadow-2xl animate-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800 mb-4">
          <div>
            <h3 className="font-semibold text-base text-slate-900 dark:text-white">
              {initialData
                ? t("categories.editTitle")
                : defaultMode === "subcategory"
                  ? (isId ? "Tambah Sub-Kategori" : "New Sub-Category")
                  : t("categories.newTitle")}
            </h3>
            <p className="text-[11px] text-slate-400">
              {appMode === "flexible" ? t("categories.formSubtitleFlexible") : t("categories.formSubtitleEnvelope")}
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
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 font-medium">
              {errorMsg}
            </div>
          )}

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              {t("categories.name")} *
            </label>
            <input
              type="text"
              placeholder={t("categories.namePlaceholder")}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={fieldClass}
              required
            />
          </div>

          {(defaultMode === "subcategory" || Boolean(initialData)) && (
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {defaultMode === "subcategory" && !initialData
                  ? (isId ? "Kategori Induk *" : "Parent Category *")
                  : (isId ? "Kategori Induk (Opsional)" : "Parent Category (Optional)")}
              </label>
              <select
                value={parentId}
                onChange={(e) => setParentId(e.target.value)}
                className={fieldClass}
                required={defaultMode === "subcategory" && !initialData}
              >
                <option value="">
                  {defaultMode === "subcategory" && !initialData
                    ? (isId ? "-- Pilih Kategori Induk --" : "-- Select Parent Category --")
                    : (isId ? "-- Kategori Utama (Tanpa Induk) --" : "-- Main Category (No Parent) --")}
                </option>
                {parentOptions.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2 rounded-xl text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium cursor-pointer"
            >
              {t("common.cancel")}
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-700 text-white font-semibold transition-colors disabled:opacity-50 cursor-pointer"
            >
              {loading
                ? t("common.saving")
                : initialData
                  ? t("categories.update")
                  : t("categories.save")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}