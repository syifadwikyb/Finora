"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, KeyRound, Landmark, Users } from "lucide-react";
import SegmentedTabs from "@/components/ui/SegmentedTabs";
import { useAuth } from "@/components/auth/AuthProvider";
import Navbar from "@/components/layout/Navbar";
import ConfirmModal from "@/components/ui/ConfirmModal";
import WalletList from "@/components/shared-wallets/WalletList";
import WalletSummary from "@/components/shared-wallets/WalletSummary";
import WalletHistory from "@/components/shared-wallets/WalletHistory";
import MoneyModal from "@/components/shared-wallets/MoneyModal";
import Modal, { inputClass } from "@/components/shared-wallets/Modal";
import {
  Account, SharedWallet, SharedWalletDetail,
  getAccounts, getSharedWallets, getSharedWalletDetail, createSharedWallet, joinSharedWallet,
  contributeToSharedWallet, withdrawFromSharedWallet, deleteSharedWalletTransaction, updateSharedWalletTransaction,
} from "@/lib/api";
import { useSettings } from "@/lib/settingsContext";

export default function SharedWalletsPage() {
  const { user, loading: authLoading } = useAuth();
  const { t } = useSettings();
  const router = useRouter();

  const [wallets, setWallets] = useState<SharedWallet[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<SharedWalletDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [form, setForm] = useState<"create" | "join" | null>(null);
  const [text, setText] = useState("");
  const [money, setMoney] = useState<"contribute" | "withdraw" | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) router.replace("/login");
  }, [authLoading, user, router]);

  const loadAll = useCallback(async () => {
    try {
      const [w, a] = await Promise.all([getSharedWallets(), getAccounts()]);
      setWallets(w.data || []);
      setAccounts(a.data || []);
      setSelectedId((id) => id || w.data?.[0]?.id || null);
    } catch (e: any) {
      setMessage(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadDetail = useCallback(async (id: string) => {
    try {
      setDetail((await getSharedWalletDetail(id)).data);
    } catch (e: any) {
      setMessage(e.message);
    }
  }, []);

  useEffect(() => { if (user) loadAll(); }, [user, loadAll]);
  useEffect(() => { if (user && selectedId) loadDetail(selectedId); }, [user, selectedId, loadDetail]);

  const refresh = async () => {
    await loadAll();
    if (selectedId) await loadDetail(selectedId);
  };

  const submitForm = async () => {
    if (!text.trim()) return;
    setSubmitting(true);
    try {
      const id = form === "create"
        ? (await createSharedWallet(text.trim())).data.id
        : (await joinSharedWallet(text.trim())).data.workspace_id;
      setForm(null);
      setText("");
      await loadAll();
      setSelectedId(id);
    } catch (e: any) {
      setForm(null);
      setMessage(e.message);
    } finally {
      setSubmitting(false);
    }
  };

  const remove = async () => {
    if (!detail || deleteId === null) return;
    setDeleting(true);
    try {
      await deleteSharedWalletTransaction(detail.id, deleteId);
      await refresh();
    } catch (e: any) {
      setMessage(e.message);
    } finally {
      setDeleting(false);
      setDeleteId(null);
    }
  };

  if (authLoading || !user) return null;

  return (
    <div className="flex-1 flex flex-col min-h-screen pb-24 md:pb-8">
      <Navbar title={t("sw.title")} subtitle={t("sw.subtitle")} />
      <main className="flex-1 p-4 md:p-6 lg:p-8 max-w-screen-2xl w-full mx-auto space-y-5">

        <SegmentedTabs
          tabs={[
            { label: t("nav.accounts"), href: "/accounts", icon: Landmark },
            { label: t("nav.sharedWallet"), href: "/shared-wallets", icon: Users },
          ]}
        />

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2">
          <button
            onClick={() => { setForm("create"); setText(""); }}
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span className="truncate">{t("sw.create")}</span>
          </button>
          <button
            onClick={() => { setForm("join"); setText(""); }}
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold cursor-pointer"
          >
            <KeyRound className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span className="truncate">{t("sw.join")}</span>
          </button>
        </div>

        {message && <button onClick={() => setMessage("")} className="w-full text-left p-3 rounded-xl bg-rose-50 text-rose-600 text-xs">{message} ✕</button>}

        {loading ? (
          <p className="text-xs text-slate-400">{t("common.loading")}</p>
        ) : wallets.length === 0 ? (
          <p className="text-xs text-slate-500 text-center py-10">{t("sw.empty")}</p>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <WalletList wallets={wallets} selectedId={selectedId} onSelect={setSelectedId} />
            {detail && detail.id === selectedId && (
              <div className="lg:col-span-2 space-y-4">
                <WalletSummary detail={detail} onAction={setMoney} />
                <WalletHistory transactions={detail.transactions} currentUserId={user.uid} onDelete={setDeleteId} onEdit={setEditing} />
              </div>
            )}
          </div>
        )}
      </main>

      {form && (
        <Modal title={form === "create" ? t("sw.create") : t("sw.join")} submitLabel={t("common.save")} submitting={submitting} onClose={() => setForm(null)} onSubmit={submitForm}>
          <input
            value={text}
            onChange={(e) => setText(form === "join" ? e.target.value.toUpperCase() : e.target.value)}
            placeholder={form === "create" ? t("sw.namePlaceholder") : t("sw.codePlaceholder")}
            className={inputClass}
            required
          />
        </Modal>
      )}

      {money && detail && (
        <MoneyModal
          mode={money}
          accounts={accounts}
          maxWithdraw={detail.my_withdrawable}
          onClose={() => setMoney(null)}
          onSubmit={async (data) => {
            const send = money === "contribute" ? contributeToSharedWallet : withdrawFromSharedWallet;
            await send(detail.id, data);
            setMoney(null);
            await refresh();
          }}
        />
      )}

      {editing && detail && (
        <MoneyModal
          mode={editing.type === "withdraw" ? "withdraw" : "contribute"}
          initial={editing}
          accounts={accounts}
          maxWithdraw={detail.my_withdrawable + (editing.type === "withdraw" ? Number(editing.amount) : 0)}
          onClose={() => setEditing(null)}
          onSubmit={async ({ amount, title }) => {
            await updateSharedWalletTransaction(detail.id, editing.id, { amount, title });
            setEditing(null);
            await refresh();
          }}
        />
      )}
      <ConfirmModal
        isOpen={deleteId !== null}
        onClose={() => setDeleteId(null)}
        onConfirm={remove}
        title={t("common.delete")}
        description={t("sw.confirmDelete")}
        confirmLabel={t("common.delete")}
        cancelLabel={t("common.cancel")}
        loading={deleting}
      />
    </div>
  );
}