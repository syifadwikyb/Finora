"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { useSettings } from "@/lib/settingsContext";
import { useOnDataChanged } from "@/lib/dataEvents";
import {
  Account,
  Category,
  FinancialPlan,
  MonthlyPlanResponse,
  createPlan,
  deletePlan,
  getAccounts,
  getCategories,
  getMonthlyPlans,
  updatePlan,
} from "@/lib/api";
import { formatCurrency } from "@/lib/utils";
import {
  CalendarRange,
  ChevronLeft,
  ChevronRight,
  Edit2,
  Plus,
  Trash2,
  TrendingDown,
  TrendingUp,
  Wallet,
  X,
} from "lucide-react";

const toDigits = (t: string) => t.replace(/\D/g, "").replace(/^0+(?=\d)/, "");
const withDots = (d: string) => d.replace(/\B(?=(\d{3})+(?!\d))/g, ".");

export default function PlanningView() {
  const { user, loading: authLoading } = useAuth();
  const { language } = useSettings();
  const isId = language === "id";

  const initialDate = useMemo(() => {
    const d = new Date();
    d.setMonth(d.getMonth() + 1);
    return { year: d.getFullYear(), month: d.getMonth() + 1 };
  }, []);

  const [year, setYear] = useState(initialDate.year);
  const [month, setMonth] = useState(initialDate.month);
  const [data, setData] = useState<MonthlyPlanResponse | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [editingPlan, setEditingPlan] = useState<FinancialPlan | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [formTitle, setFormTitle] = useState("");
  const [formType, setFormType] = useState<"income" | "expense">("expense");
  const [formAmount, setFormAmount] = useState("");
  const [formCategoryId, setFormCategoryId] = useState("");
  const [formAccountId, setFormAccountId] = useState("");
  const [formNote, setFormNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const loadPlans = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [planRes, catRes, accRes] = await Promise.all([
        getMonthlyPlans(year, month),
        getCategories().catch(() => ({ data: [] })),
        getAccounts().catch(() => ({ data: [] })),
      ]);
      setData(planRes.data);
      setCategories(catRes.data || []);
      setAccounts(accRes.data || []);
    } catch (err: any) {
      showToast(err.message || (isId ? "Gagal memuat planning" : "Failed to load plans"));
    } finally {
      setLoading(false);
    }
  }, [user, year, month, isId]);

  useEffect(() => {
    if (user && !authLoading) loadPlans();
  }, [user, authLoading, loadPlans]);

  useOnDataChanged(() => {
    loadPlans();
  });

  const prevMonth = () => {
    if (month === 1) {
      setYear((y) => y - 1);
      setMonth(12);
    } else {
      setMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (month === 12) {
      setYear((y) => y + 1);
      setMonth(1);
    } else {
      setMonth((m) => m + 1);
    }
  };

  const monthLabel = useMemo(() => {
    return new Date(year, month - 1, 1).toLocaleDateString(isId ? "id-ID" : "en-US", {
      month: "long",
      year: "numeric",
    });
  }, [year, month, isId]);

  const calendarCells = useMemo(() => {
    const firstDay = new Date(year, month - 1, 1).getDay();
    const daysInMonth = new Date(year, month, 0).getDate();
    const cells: (number | null)[] = [];
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);
    return cells;
  }, [year, month]);

  const plansByDate = useMemo(() => {
    const map = new Map<string, FinancialPlan[]>();
    (data?.plans || []).forEach((p) => {
      const key = p.plan_date.slice(0, 10);
      map.set(key, [...(map.get(key) || []), p]);
    });
    return map;
  }, [data]);

  const openDateModal = (day: number) => {
    const dateStr = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    setSelectedDate(dateStr);
    setShowForm(false);
    setEditingPlan(null);
  };

  const openAddForm = () => {
    setEditingPlan(null);
    setFormTitle("");
    setFormType("expense");
    setFormAmount("");
    setFormCategoryId("");
    setFormAccountId("");
    setFormNote("");
    setShowForm(true);
  };

  const openEditForm = (plan: FinancialPlan) => {
    setEditingPlan(plan);
    setFormTitle(plan.title);
    setFormType(plan.type);
    setFormAmount(String(Math.round(Number(plan.amount))));
    setFormCategoryId(plan.category_id ? String(plan.category_id) : "");
    setFormAccountId(plan.account_id ? String(plan.account_id) : "");
    setFormNote(plan.note || "");
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDate) return;
    const numAmount = Number(formAmount);
    if (!formTitle.trim() || !numAmount || numAmount <= 0) return;

    setSubmitting(true);
    try {
      const payload = {
        title: formTitle.trim(),
        type: formType,
        amount: numAmount,
        plan_date: selectedDate,
        category_id: formCategoryId ? Number(formCategoryId) : null,
        account_id: formAccountId ? Number(formAccountId) : null,
        note: formNote.trim() || null,
      };
      if (editingPlan) {
        await updatePlan(editingPlan.id, payload);
        showToast(isId ? "Planning diperbarui." : "Plan updated.");
      } else {
        await createPlan(payload);
        showToast(isId ? "Planning disimpan." : "Plan saved.");
      }
      setShowForm(false);
      setEditingPlan(null);
      await loadPlans();
    } catch (err: any) {
      showToast(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await deletePlan(id);
      showToast(isId ? "Planning dihapus." : "Plan deleted.");
      await loadPlans();
    } catch (err: any) {
      showToast(err.message);
    }
  };

  const dayNames = isId
    ? ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"]
    : ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  const selectedDayPlans = selectedDate ? plansByDate.get(selectedDate) || [] : [];

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed bottom-24 md:bottom-6 right-4 sm:right-6 z-50 bg-slate-900 dark:bg-emerald-700 text-white px-4 py-3 rounded-xl shadow-md text-xs font-semibold">
          {toast}
        </div>
      )}

      {/* Month Switcher */}
      <div className="flex items-center justify-between bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 flex items-center justify-center">
            <CalendarRange className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white capitalize">
              {monthLabel}
            </h2>
            <p className="text-[11px] text-slate-400">
              {isId ? "Klik tanggal pada kalender untuk melihat atau mengubah rencana" : "Tap any date to view or edit plans"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={prevMonth}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            aria-label="Previous month"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={nextMonth}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            aria-label="Next month"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-400 font-medium">
              {isId ? "Rencana Pemasukan" : "Planned Income"}
            </span>
            <p className="text-lg font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">
              {formatCurrency(data?.plannedIncome || 0)}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 flex items-center justify-center">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-400 font-medium">
              {isId ? "Rencana Pengeluaran" : "Planned Expense"}
            </span>
            <p className="text-lg font-extrabold text-rose-600 dark:text-rose-400 mt-1">
              {formatCurrency(data?.plannedExpense || 0)}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 flex items-center justify-center">
            <TrendingDown className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-400 font-medium">
              {isId ? "Sisa Uang Bulan Ini" : "Remaining Balance"}
            </span>
            <p
              className={`text-lg font-extrabold mt-1 ${(data?.remaining || 0) >= 0
                ? "text-slate-900 dark:text-white"
                : "text-rose-600 dark:text-rose-400"
                }`}
            >
              {formatCurrency(data?.remaining || 0)}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 flex items-center justify-center">
            <Wallet className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Calendar Grid */}
      {loading ? (
        <div className="h-96 rounded-2xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-2 sm:p-4 shadow-xs">
          <div className="grid grid-cols-7 gap-1 mb-1">
            {dayNames.map((d) => (
              <div key={d} className="text-center text-[10px] sm:text-xs font-semibold text-slate-400 py-1">
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {calendarCells.map((day, idx) => {
              if (!day) return <div key={`empty-${idx}`} />;
              const dateStr = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
              const dayPlans = plansByDate.get(dateStr) || [];
              const inc = dayPlans.filter((p) => p.type === "income").reduce((s, p) => s + Number(p.amount), 0);
              const exp = dayPlans.filter((p) => p.type === "expense").reduce((s, p) => s + Number(p.amount), 0);
              const isSelected = dateStr === selectedDate;

              return (
                <button
                  key={dateStr}
                  type="button"
                  onClick={() => openDateModal(day)}
                  className={`min-h-[3.75rem] sm:min-h-[5rem] rounded-xl border p-1 text-left flex flex-col justify-between transition-colors cursor-pointer ${isSelected
                    ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 ring-1 ring-emerald-500"
                    : "border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                    }`}
                >
                  <span className="text-[11px] sm:text-xs font-bold text-slate-700 dark:text-slate-300">{day}</span>
                  {(inc > 0 || exp > 0) && (
                    <span className="space-y-0.5 leading-none w-full overflow-hidden">
                      {inc > 0 && (
                        <span className="block text-[9px] sm:text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 truncate">
                          +{formatCurrency(inc)}
                        </span>
                      )}
                      {exp > 0 && (
                        <span className="block text-[9px] sm:text-[10px] font-semibold text-rose-600 dark:text-rose-400 truncate">
                          -{formatCurrency(exp)}
                        </span>
                      )}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Modal Detail & Edit Planning per Tanggal */}
      {selectedDate && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full max-w-lg rounded-2xl p-6 shadow-2xl max-h-[90vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="font-bold text-base text-slate-900 dark:text-white">
                  {isId ? "Detail Planning" : "Plan Details"} · {selectedDate}
                </h3>
                <p className="text-xs text-slate-400">
                  {isId ? "Tambah, ubah, atau hapus rencana di tanggal ini" : "Add, edit, or delete plans for this date"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDate(null)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {!showForm ? (
              <>
                <button
                  type="button"
                  onClick={openAddForm}
                  className="w-full py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  {isId ? "Tambah Rencana di Tanggal Ini" : "Add Plan on This Date"}
                </button>

                {selectedDayPlans.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-6">
                    {isId ? "Belum ada planning di tanggal ini." : "No plans on this date yet."}
                  </p>
                ) : (
                  <div className="space-y-2">
                    {selectedDayPlans.map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between gap-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-xs text-slate-900 dark:text-white truncate">{p.title}</p>
                          <p className="text-[10px] text-slate-400">
                            {p.category_name || (isId ? "Tanpa kategori" : "No category")}
                            {p.account_name ? ` • ${p.account_name}` : ""}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span
                            className={`font-bold text-xs ${p.type === "income" ? "text-emerald-600" : "text-rose-600"
                              }`}
                          >
                            {p.type === "income" ? "+" : "-"}{formatCurrency(p.amount)}
                          </span>
                          <button
                            type="button"
                            onClick={() => openEditForm(p)}
                            className="p-1 text-slate-400 hover:text-emerald-600 cursor-pointer"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(p.id)}
                            className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <form onSubmit={handleSave} className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setFormType("expense")}
                    className={`py-2 rounded-lg font-semibold cursor-pointer ${formType === "expense" ? "bg-rose-600 text-white" : "text-slate-500"
                      }`}
                  >
                    {isId ? "Pengeluaran" : "Expense"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormType("income")}
                    className={`py-2 rounded-lg font-semibold cursor-pointer ${formType === "income" ? "bg-emerald-700 text-white" : "text-slate-500"
                      }`}
                  >
                    {isId ? "Pemasukan" : "Income"}
                  </button>
                </div>

                <div>
                  <label className="block font-semibold mb-1">{isId ? "Judul *" : "Title *"}</label>
                  <input
                    type="text"
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    placeholder={isId ? "Contoh: Bayar Kos, Gaji" : "e.g. Rent, Salary"}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                    required
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1">{isId ? "Nominal (Rp) *" : "Amount (Rp) *"}</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={withDots(formAmount)}
                    onChange={(e) => setFormAmount(toDigits(e.target.value))}
                    placeholder="500.000"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold mb-1">{isId ? "Kategori" : "Category"}</label>
                    <select
                      value={formCategoryId}
                      onChange={(e) => setFormCategoryId(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                    >
                      <option value="">{isId ? "-- Opsional --" : "-- Optional --"}</option>
                      {(() => {
                        const subs = categories.filter((c) => Boolean(c.parent_id));
                        const grouped = new Map<string, Category[]>();
                        subs.forEach((s) => {
                          const parentLabel = s.parent_name || (isId ? "Lainnya" : "Other");
                          grouped.set(parentLabel, [...(grouped.get(parentLabel) || []), s]);
                        });
                        return Array.from(grouped.entries()).map(([parentName, items]) => (
                          <optgroup key={parentName} label={parentName}>
                            {items.map((sub) => (
                              <option key={sub.id} value={sub.id}>
                                &nbsp;&nbsp;- {sub.name}
                              </option>
                            ))}
                          </optgroup>
                        ));
                      })()}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">{isId ? "Akun" : "Account"}</label>
                    <select
                      value={formAccountId}
                      onChange={(e) => setFormAccountId(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                    >
                      <option value="">{isId ? "-- Opsional --" : "-- Optional --"}</option>
                      {accounts.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-semibold mb-1">{isId ? "Catatan" : "Note"}</label>
                  <input
                    type="text"
                    value={formNote}
                    onChange={(e) => setFormNote(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowForm(false)}
                    className="px-4 py-2 rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
                  >
                    {isId ? "Batal" : "Cancel"}
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2 rounded-xl bg-emerald-700 text-white font-semibold cursor-pointer"
                  >
                    {submitting ? (isId ? "Menyimpan..." : "Saving...") : (isId ? "Simpan" : "Save")}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
