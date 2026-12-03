"use client";

import { useEffect, useState, useCallback } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { useRouter } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import {
  Account,
  SharedWallet,
  SharedWalletDetail,
  SharedWalletTransaction,
  getAccounts,
  getSharedWallets,
  createSharedWallet,
  joinSharedWallet,
  getSharedWalletDetail,
  contributeToSharedWallet,
  withdrawFromSharedWallet,
  createSharedWalletTransaction,
  updateSharedWalletTransaction,
  deleteSharedWalletTransaction,
} from "@/lib/api";
import { formatCurrency } from "@/lib/utils";
import {
  Users,
  Plus,
  KeyRound,
  Copy,
  Check,
  ArrowUpRight,
  ArrowDownLeft,
  Wallet,
  Trash2,
  Edit2,
  X,
  RefreshCw,
} from "lucide-react";

const toDigits = (t: string) => t.replace(/\D/g, "").replace(/^0+(?=\d)/, "");
const withDots = (d: string) => d.replace(/\B(?=(\d{3})+(?!\d))/g, ".");

export default function SharedWalletsPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const [wallets, setWallets] = useState<SharedWallet[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<SharedWalletDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [copiedCode, setCopiedCode] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Modals
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState("");
  const [showJoin, setShowJoin] = useState(false);
  const [joinCode, setJoinCode] = useState("");

  // Action modal: contribute | withdraw | expense | income | edit
  const [actionMode, setActionMode] = useState<"contribute" | "withdraw" | "expense" | "income" | "edit" | null>(null);
  const [editingTx, setEditingTx] = useState<SharedWalletTransaction | null>(null);
  const [formTitle, setFormTitle] = useState("");
  const [formAmount, setFormAmount] = useState("");
  const [formAccountId, setFormAccountId] = useState("");
  const [formDesc, setFormDesc] = useState("");
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    if (!authLoading && !user) router.replace("/login");
  }, [authLoading, user, router]);

  const loadAll = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [wsRes, accRes] = await Promise.all([getSharedWallets(), getAccounts()]);
      setWallets(wsRes.data || []);
      setAccounts(accRes.data || []);
      if (wsRes.data?.length && !selectedId) {
        setSelectedId(wsRes.data[0].id);
      }
    } catch (e: any) {
      showToast(e.message || "Gagal memuat data");
    } finally {
      setLoading(false);
    }
  }, [user, selectedId]);

  const loadDetail = useCallback(async (id: string) => {
    try {
      const res = await getSharedWalletDetail(id);
      setDetail(res.data);
    } catch (e: any) {
      showToast(e.message || "Gagal memuat detail");
    }
  }, []);

  useEffect(() => {
    if (user && !authLoading) loadAll();
  }, [user, authLoading, loadAll]);

  useEffect(() => {
    if (selectedId && user) loadDetail(selectedId);
    else setDetail(null);
  }, [selectedId, user, loadDetail]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setSubmitting(true);
    try {
      const res = await createSharedWallet(newName.trim());
      setShowCreate(false);
      setNewName("");
      await loadAll();
      setSelectedId(res.data.id);
      showToast(`Dompet "${res.data.name}" berhasil dibuat!`);
    } catch (err: any) {
      showToast(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinCode.trim()) return;
    setSubmitting(true);
    try {
      const res = await joinSharedWallet(joinCode.trim());
      setShowJoin(false);
      setJoinCode("");
      await loadAll();
      setSelectedId(res.data.workspace_id);
      showToast(`Berhasil bergabung ke "${res.data.name}"!`);
    } catch (err: any) {
      showToast(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const openAction = (mode: "contribute" | "withdraw" | "expense" | "income") => {
    setActionMode(mode);
    setEditingTx(null);
    setFormTitle(
      mode === "contribute" ? "Setor ke Dompet Bersama" : mode === "withdraw" ? "Tarik Dana ke Rekening" : ""
    );
    setFormAmount("");
    setFormAccountId(accounts[0] ? String(accounts[0].id) : "");
    setFormDesc("");
    setFormError("");
  };

  const openEdit = (tx: SharedWalletTransaction) => {
    setActionMode("edit");
    setEditingTx(tx);
    setFormTitle(tx.title);
    setFormAmount(String(Math.round(Number(tx.amount))));
    setFormDesc(tx.description || "");
    setFormError("");
  };

  const handleActionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail || !actionMode) return;
    setFormError("");
    const numAmount = Number(formAmount);
    if (!numAmount || numAmount <= 0) {
      setFormError("Nominal harus lebih besar dari 0.");
      return;
    }

    setSubmitting(true);
    try {
      if (actionMode === "contribute") {
        await contributeToSharedWallet(detail.id, {
          account_id: Number(formAccountId),
          amount: numAmount,
          title: formTitle.trim() || "Setor ke Dompet Bersama",
          description: formDesc.trim() || undefined,
        });
        showToast("Dana berhasil disetor ke dompet bersama.");
      } else if (actionMode === "withdraw") {
        await withdrawFromSharedWallet(detail.id, {
          account_id: Number(formAccountId),
          amount: numAmount,
          title: formTitle.trim() || "Tarik Dana ke Rekening",
          description: formDesc.trim() || undefined,
        });
        showToast("Dana berhasil ditarik ke rekening Anda.");
      } else if (actionMode === "expense" || actionMode === "income") {
        if (!formTitle.trim()) {
          setFormError("Judul wajib diisi.");
          setSubmitting(false);
          return;
        }
        await createSharedWalletTransaction(detail.id, {
          type: actionMode,
          title: formTitle.trim(),
          amount: numAmount,
          description: formDesc.trim() || undefined,
        });
        showToast("Transaksi dompet bersama tersimpan.");
      } else if (actionMode === "edit" && editingTx) {
        await updateSharedWalletTransaction(detail.id, editingTx.id, {
          title: formTitle.trim(),
          amount: numAmount,
          description: formDesc.trim() || undefined,
        });
        showToast("Transaksi diperbarui.");
      }

      setActionMode(null);
      await Promise.all([loadDetail(detail.id), loadAll()]);
    } catch (err: any) {
      setFormError(err.message || "Terjadi kesalahan");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteTx = async (txId: number) => {
    if (!detail) return;
    try {
      await deleteSharedWalletTransaction(detail.id, txId);
      showToast("Transaksi dihapus.");
      await Promise.all([loadDetail(detail.id), loadAll()]);
    } catch (err: any) {
      showToast(err.message);
    }
  };

  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  if (authLoading || !user) return null;

  return (
    <div className="flex-1 flex flex-col min-h-screen pb-24 md:pb-8">
      <Navbar title="Dompet Bersama" subtitle="Kelola dana bersama dengan kode undangan." />

      {toast && (
        <div className="fixed bottom-24 md:bottom-6 right-4 sm:right-6 z-50 bg-slate-900 dark:bg-emerald-700 text-white px-4 py-3 rounded-xl shadow-md text-xs font-semibold">
          {toast}
        </div>
      )}

      <main className="flex-1 p-4 md:p-6 lg:p-8 max-w-6xl w-full mx-auto space-y-6">
        {/* Header Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowCreate(true)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Buat Dompet Bersama
            </button>
            <button
              onClick={() => setShowJoin(true)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
            >
              <KeyRound className="w-4 h-4 text-emerald-600" />
              Gabung Pakai Kode
            </button>
          </div>
          <button
            onClick={() => {
              loadAll();
              if (selectedId) loadDetail(selectedId);
            }}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>

        {/* Wallet Tabs */}
        {loading ? (
          <div className="h-32 rounded-2xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
        ) : wallets.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center space-y-3">
            <Users className="w-10 h-10 text-slate-300 mx-auto" />
            <h3 className="font-bold text-slate-800 dark:text-white text-sm">Belum Ada Dompet Bersama</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Buat dompet bersama baru untuk mendapatkan kode undangan, atau masukkan kode dari teman Anda untuk bergabung.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* List Dompet */}
            <div className="space-y-2.5">
              {wallets.map((w) => (
                <button
                  key={w.id}
                  onClick={() => setSelectedId(w.id)}
                  className={`w-full text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                    selectedId === w.id
                      ? "bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-500 shadow-xs"
                      : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-slate-900 dark:text-white">{w.name}</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold">
                      {w.member_count || 1} anggota
                    </span>
                  </div>
                  <p className="text-base font-extrabold text-emerald-700 dark:text-emerald-400 mt-1">
                    {formatCurrency(w.balance)}
                  </p>
                </button>
              ))}
            </div>

            {/* Detail Dompet */}
            {detail && (
              <div className="lg:col-span-2 space-y-4">
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">{detail.name}</h2>
                      <p className="text-2xl font-black text-emerald-700 dark:text-emerald-400 mt-0.5">
                        {formatCurrency(detail.balance)}
                      </p>
                    </div>
                    {detail.invite_code && (
                      <button
                        onClick={() => copyCode(detail.invite_code!)}
                        className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-mono font-bold text-slate-800 dark:text-slate-200 cursor-pointer"
                      >
                        <span>Kode: {detail.invite_code}</span>
                        {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    )}
                  </div>

                  {/* Info Kontribusi Saya */}
                  <div className="grid grid-cols-3 gap-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-xs">
                    <div>
                      <span className="text-[10px] text-slate-400 block">Total Setoran Saya</span>
                      <span className="font-bold text-slate-900 dark:text-white">{formatCurrency(detail.my_contributed)}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block">Sudah Ditarik</span>
                      <span className="font-bold text-slate-900 dark:text-white">{formatCurrency(detail.my_withdrawn)}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block">Maks. Bisa Ditarik</span>
                      <span className="font-bold text-emerald-600 dark:text-emerald-400">{formatCurrency(detail.my_withdrawable)}</span>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <button
                      onClick={() => openAction("contribute")}
                      className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer"
                    >
                      <ArrowUpRight className="w-3.5 h-3.5" />
                      Setor Dana
                    </button>
                    <button
                      onClick={() => openAction("withdraw")}
                      disabled={detail.my_withdrawable <= 0}
                      className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white text-xs font-semibold cursor-pointer"
                    >
                      <ArrowDownLeft className="w-3.5 h-3.5" />
                      Tarik Kembali
                    </button>
                    <button
                      onClick={() => openAction("expense")}
                      className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      <Wallet className="w-3.5 h-3.5" />
                      Pengeluaran
                    </button>
                    <button
                      onClick={() => openAction("income")}
                      className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Pemasukan
                    </button>
                  </div>
                </div>

                {/* Riwayat Transaksi Dompet Bersama */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white">Riwayat Transaksi Bersama</h3>
                  {detail.transactions.length === 0 ? (
                    <p className="text-xs text-slate-400 py-4 text-center">Belum ada transaksi di dompet ini.</p>
                  ) : (
                    <div className="space-y-2">
                      {detail.transactions.map((tx) => {
                        const isMine = tx.user_id === user.uid;
                        const isPlus = tx.type === "contribute" || tx.type === "income";
                        return (
                          <div
                            key={tx.id}
                            className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-xs text-slate-900 dark:text-white truncate">{tx.title}</span>
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                                  {tx.type}
                                </span>
                                {isMine && (
                                  <span className="text-[10px] text-emerald-600 font-semibold">(Saya)</span>
                                )}
                              </div>
                              <p className="text-[10px] text-slate-400 mt-0.5">
                                {String(tx.transaction_date).slice(0, 10)}
                                {tx.account_name ? ` • ${tx.account_name}` : ""}
                              </p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className={`font-bold text-xs ${isPlus ? "text-emerald-600" : "text-rose-600"}`}>
                                {isPlus ? "+" : "-"}{formatCurrency(tx.amount)}
                              </span>
                              {isMine && (
                                <>
                                  {tx.type !== "contribute" && tx.type !== "withdraw" && (
                                    <button
                                      onClick={() => openEdit(tx)}
                                      className="p-1 text-slate-400 hover:text-emerald-600 cursor-pointer"
                                      title="Edit"
                                    >
                                      <Edit2 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                  <button
                                    onClick={() => handleDeleteTx(tx.id)}
                                    className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                                    title="Hapus"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Modal Buat Dompet */}
      {showCreate && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <form onSubmit={handleCreate} className="bg-white dark:bg-slate-900 rounded-2xl p-6 w-full max-w-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">Buat Dompet Bersama</h3>
              <button type="button" onClick={() => setShowCreate(false)} className="text-slate-400 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              placeholder="Contoh: Liburan Bali, Kas Keluarga"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
              required
            />
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-xl bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
            >
              {submitting ? "Membuat..." : "Buat & Dapatkan Kode"}
            </button>
          </form>
        </div>
      )}

      {/* Modal Gabung Pakai Kode */}
      {showJoin && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <form onSubmit={handleJoin} className="bg-white dark:bg-slate-900 rounded-2xl p-6 w-full max-w-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">Gabung Dompet Bersama</h3>
              <button type="button" onClick={() => setShowJoin(false)} className="text-slate-400 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              placeholder="Masukkan kode undangan (misal: A7B9K2)"
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              className="w-full px-3 py-2 text-xs font-mono uppercase rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
              required
            />
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-xl bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
            >
              {submitting ? "Bergabung..." : "Gabung Sekarang"}
            </button>
          </form>
        </div>
      )}

      {/* Modal Setor / Tarik / Transaksi */}
      {actionMode && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <form onSubmit={handleActionSubmit} className="bg-white dark:bg-slate-900 rounded-2xl p-6 w-full max-w-md space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                {actionMode === "contribute" && "Setor Dana ke Dompet Bersama"}
                {actionMode === "withdraw" && "Tarik Dana ke Rekening Pribadi"}
                {actionMode === "expense" && "Catat Pengeluaran Bersama"}
                {actionMode === "income" && "Catat Pemasukan Bersama"}
                {actionMode === "edit" && "Ubah Transaksi"}
              </h3>
              <button type="button" onClick={() => setActionMode(null)} className="text-slate-400 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="p-2.5 rounded-xl bg-rose-50 text-rose-600 border border-rose-200 font-medium">{formError}</div>
            )}

            {(actionMode === "contribute" || actionMode === "withdraw") && (
              <div>
                <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">
                  {actionMode === "contribute" ? "Rekening Sumber Dana" : "Rekening Tujuan Pengembalian"}
                </label>
                <select
                  value={formAccountId}
                  onChange={(e) => setFormAccountId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  required
                >
                  {accounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.name} (Saldo: {formatCurrency(acc.current_balance)})
                    </option>
                  ))}
                </select>
                {actionMode === "withdraw" && detail && (
                  <p className="text-[10px] text-emerald-600 mt-1">
                    Maksimal yang bisa ditarik kembali: {formatCurrency(detail.my_withdrawable)}
                  </p>
                )}
              </div>
            )}

            <div>
              <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">Judul / Keterangan</label>
              <input
                type="text"
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                placeholder="Contoh: Belanja bahan, Iuran bulanan"
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                required
              />
            </div>

            <div>
              <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">Nominal (Rp)</label>
              <input
                type="text"
                inputMode="numeric"
                value={withDots(formAmount)}
                onChange={(e) => setFormAmount(toDigits(e.target.value))}
                placeholder="50.000"
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                required
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold cursor-pointer"
            >
              {submitting ? "Memproses..." : "Simpan"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
