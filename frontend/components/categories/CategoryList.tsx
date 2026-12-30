"use client";

import { Category } from "@/lib/api";
import { Edit2, FolderOpen, Tags, Trash2, CornerDownRight } from "lucide-react";
import { useSettings } from "@/lib/settingsContext";

interface CategoryListProps {
  categories: Category[];
  onEdit: (category: Category) => void;
  onDelete: (category: Category) => void;
}

export default function CategoryList({ categories, onEdit, onDelete }: CategoryListProps) {
  const { t, language } = useSettings();
  const isId = language === "id";

  if (categories.length === 0) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center shadow-xs flex flex-col items-center justify-center">
        <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 mb-3">
          <FolderOpen className="w-6 h-6" />
        </div>
        <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
          {t("categories.noCategories")}
        </p>
        <p className="text-xs text-slate-400 mt-1">
          {t("categories.emptyDescFlexible")}
        </p>
      </div>
    );
  }

  // Kelompokkan kategori utama dan sub-kategorinya
  const parentIds = new Set(categories.filter((c) => !c.parent_id).map((c) => c.id));
  const mainCategories = categories.filter((c) => !c.parent_id || !parentIds.has(c.parent_id));
  const subsByParent = new Map<number, Category[]>();

  for (const cat of categories) {
    if (cat.parent_id && parentIds.has(cat.parent_id)) {
      const list = subsByParent.get(cat.parent_id) || [];
      list.push(cat);
      subsByParent.set(cat.parent_id, list);
    }
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {mainCategories.map((cat) => {
        const subs = subsByParent.get(cat.id) || [];
        return (
          <div
            key={cat.id}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs hover:shadow-md transition-all flex flex-col gap-3"
          >
            {/* Kategori Utama */}
            <div className="flex items-center justify-between gap-2 group">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <Tags className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h4 className="font-bold text-sm text-slate-900 dark:text-white truncate">{cat.name}</h4>
                  <span className="text-[11px] text-slate-400 font-medium">
                    {subs.length > 0
                      ? isId
                        ? `${subs.length} sub-kategori`
                        : `${subs.length} sub-categories`
                      : isId
                        ? "Kategori Utama"
                        : "Main Category"}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => onEdit(cat)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors cursor-pointer"
                  title={t("categories.editTooltip")}
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(cat)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                  title={t("categories.deleteTooltip")}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Daftar Sub-Kategori */}
            {subs.length > 0 && (
              <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
                {subs.map((sub) => (
                  <div
                    key={sub.id}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-emerald-50/70 dark:bg-slate-800/80 border border-emerald-100/80 dark:border-slate-700/60 hover:bg-emerald-50 dark:hover:bg-slate-800 transition-colors"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <CornerDownRight className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                      <span className="text-xs font-medium text-slate-700 dark:text-slate-200 truncate">
                        {sub.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onEdit(sub)}
                        className="p-1 rounded-md text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors cursor-pointer"
                        title={t("categories.editTooltip")}
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(sub)}
                        className="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                        title={t("categories.deleteTooltip")}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
