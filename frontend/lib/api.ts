const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
import { auth } from "@/lib/firebase";

export interface Account {
  id: number;
  name: string;
  type: string;
  account_number?: string | null;
  current_balance: number;
  created_at?: string;
  updated_at?: string;
  categories?: { id: number; name: string; current_balance?: number }[];
}

export interface Category {
  id: number;
  name: string;
  account_id?: number | null;
  parent_id?: number | null;
  parent_name?: string | null;
  current_balance?: number;
  account?: {
    id: number;
    name: string;
    type: string;
    current_balance: number;
  };
  created_at?: string;
}

export interface TransactionAllocationItem {
  category_id: number | string;
  amount: number | string;
}

export interface Transaction {
  id: number;
  title: string;
  amount: number;
  type: "income" | "expense";
  category_id?: number | null;
  account_id?: number | null;
  description?: string | null;
  allocations?: TransactionAllocationItem[] | null;
  transaction_date: string;
  created_at?: string;
  categories?: {
    id: number;
    name: string;
  };
  account?: {
    id: number;
    name: string;
    type: string;
  };
}

export interface Transfer {
  id: number;
  amount: number;
  note?: string | null;
  transfer_date: string;
  created_at?: string;
  from_category_id?: number | null;
  to_category_id?: number | null;
  from_account_id?: number | null;
  to_account_id?: number | null;
  from_category_name?: string | null;
  to_category_name?: string | null;
  from_account_name?: string | null;
  to_account_name?: string | null;
}

export interface TransactionFilters {
  type?: string;
  category_id?: string | number;
  account_id?: string | number;
  date?: string;
  start_date?: string;
  end_date?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface DashboardData {
  totalIncome: number;
  totalExpense: number;
  balance: number;
  totalTransactions: number;
  recentTransactions: Transaction[];
  recentTransfers?: Transfer[];
  monthlySummary?: {
    month: string;
    income: number;
    expense: number;
    balance: number;
  }[];
  expenseOverview: {
    categoryName: string;
    totalAmount: number;
    percentage: number;
  }[];
  expenseOverviewByMonth?: Record<string, {
    categoryName: string;
    totalAmount: number;
    percentage: number;
  }[]>;
  accountsSummary: {
    id: number;
    name: string;
    type: string;
    current_balance: number;
    categories?: {
      id: number;
      name: string;
      current_balance?: number;
    }[];
  }[];
}

// ================= HELPERS =================

// Helper untuk menambahkan token auth ke request
const getAuthHeaders = async (): Promise<HeadersInit> => {
  await auth.authStateReady();

  const user = auth.currentUser;
  if (!user) {
    throw new Error("Sesi login tidak ditemukan. Silakan login ulang.");
  }

  const token = await user.getIdToken();
  const lang = typeof window !== "undefined" ? localStorage.getItem("finora_language") || "id" : "id";
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
    "x-lang": lang,
  };
};

// Ambil uid user yang sedang login (tunggu Firebase siap).
// Backend membaca userId dari query (?userId=) atau body (user_id).
const getUserId = async (): Promise<string> => {
  await auth.authStateReady();
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error("Sesi login tidak ditemukan. Silakan login ulang.");
  }
  return uid;
};

// Tambahkan ?userId=... ke URL
const withUserId = async (url: string): Promise<string> => {
  const userId = await getUserId();
  const sep = url.includes("?") ? "&" : "?";
  return `${url}${sep}userId=${encodeURIComponent(userId)}`;
};

// ================= ACCOUNTS API =================
export const getAccounts = async () => {
  const headers = await getAuthHeaders();
  const url = await withUserId(`${API_URL}/accounts`);
  const res = await fetch(url, { headers, cache: "no-store" });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || "Failed to fetch accounts");
  }
  return res.json();
};

export const getAccountById = async (id: number) => {
  const headers = await getAuthHeaders();
  const url = await withUserId(`${API_URL}/accounts/${id}`);
  const res = await fetch(url, { headers, cache: "no-store" });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || "Failed to fetch account");
  }
  return res.json();
};

export const createAccount = async (data: {
  name: string;
  type?: string;
  account_number?: string;
  current_balance?: number;
}) => {
  const headers = await getAuthHeaders();
  const user_id = await getUserId();
  const res = await fetch(`${API_URL}/accounts`, {
    method: "POST",
    headers,
    body: JSON.stringify({ ...data, user_id }),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || "Failed to create account");
  }
  return res.json();
};

export const updateAccount = async (
  id: number,
  data: { name?: string; type?: string; account_number?: string }
) => {
  const headers = await getAuthHeaders();
  const user_id = await getUserId();
  const res = await fetch(`${API_URL}/accounts/${id}`, {
    method: "PUT",
    headers,
    body: JSON.stringify({ ...data, user_id }),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || "Failed to update account");
  }
  return res.json();
};

export const deleteAccount = async (id: number) => {
  const headers = await getAuthHeaders();
  const url = await withUserId(`${API_URL}/accounts/${id}`);
  const res = await fetch(url, { method: "DELETE", headers });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || "Failed to delete account");
  }
  return res.json();
};

// ================= CATEGORIES API =================
export const getCategories = async () => {
  const headers = await getAuthHeaders();
  const url = await withUserId(`${API_URL}/categories`);
  const res = await fetch(url, { headers, cache: "no-store" });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || "Failed to fetch categories");
  }
  return res.json();
};

export const createCategory = async (data: { name: string; account_id?: number | null }) => {
  const headers = await getAuthHeaders();
  const user_id = await getUserId();
  const res = await fetch(`${API_URL}/categories`, {
    method: "POST",
    headers,
    body: JSON.stringify({ ...data, user_id }),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || "Failed to create category");
  }
  return res.json();
};

export const updateCategory = async (
  id: number,
  data: { name: string; account_id?: number | null }
) => {
  const headers = await getAuthHeaders();
  const user_id = await getUserId();
  const res = await fetch(`${API_URL}/categories/${id}`, {
    method: "PUT",
    headers,
    body: JSON.stringify({ ...data, user_id }),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || "Failed to update category");
  }
  return res.json();
};

export const deleteCategory = async (id: number) => {
  const headers = await getAuthHeaders();
  const url = await withUserId(`${API_URL}/categories/${id}`);
  const res = await fetch(url, { method: "DELETE", headers });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || "Failed to delete category");
  }
  return res.json();
};

// ================= TRANSACTIONS API =================
export const getTransactions = async (filters: TransactionFilters = {}) => {
  const headers = await getAuthHeaders();
  const query = new URLSearchParams();

  query.append("userId", await getUserId());
  if (filters.type) query.append("type", filters.type);
  if (filters.category_id) query.append("category_id", String(filters.category_id));
  if (filters.account_id) query.append("account_id", String(filters.account_id));
  if (filters.date) query.append("date", filters.date);
  if (filters.start_date) query.append("start_date", filters.start_date);
  if (filters.end_date) query.append("end_date", filters.end_date);
  if (filters.search) query.append("search", filters.search);
  if (filters.page) query.append("page", String(filters.page));
  if (filters.limit) query.append("limit", String(filters.limit));

  const url = `${API_URL}/transactions?${query.toString()}`;
  const res = await fetch(url, { headers, cache: "no-store" });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || "Failed to fetch transactions");
  }
  return res.json();
};

export const createTransaction = async (data: {
  title: string;
  amount: number;
  type: "income" | "expense";
  category_id?: number | null;
  account_id?: number | null;
  description?: string;
  allocations?: { category_id: number; amount: number }[];
  transaction_date: string;
}) => {
  const headers = await getAuthHeaders();
  const user_id = await getUserId();
  const res = await fetch(`${API_URL}/transactions`, {
    method: "POST",
    headers,
    body: JSON.stringify({ ...data, user_id }),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || "Failed to create transaction");
  }
  return res.json();
};

export const updateTransaction = async (
  id: number,
  data: {
    title?: string;
    amount?: number;
    type?: "income" | "expense";
    category_id?: number | null;
    account_id?: number | null;
    description?: string;
    allocations?: { category_id: number; amount: number }[];
    transaction_date?: string;
  }
) => {
  const headers = await getAuthHeaders();
  const user_id = await getUserId();
  const res = await fetch(`${API_URL}/transactions/${id}`, {
    method: "PUT",
    headers,
    body: JSON.stringify({ ...data, user_id }),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || "Failed to update transaction");
  }
  return res.json();
};

export const deleteTransaction = async (id: number) => {
  const headers = await getAuthHeaders();
  const url = await withUserId(`${API_URL}/transactions/${id}`);
  const res = await fetch(url, { method: "DELETE", headers });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || "Failed to delete transaction");
  }
  return res.json();
};

// ================= DASHBOARD API =================
export const getDashboard = async () => {
  const headers = await getAuthHeaders();
  const url = await withUserId(`${API_URL}/dashboard`);
  const res = await fetch(url, { headers, cache: "no-store" });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(
      errorData.message || `Failed to fetch dashboard data (${res.status})`
    );
  }
  return res.json();
};

// ================= TRANSFERS API =================
// ================= TRANSFERS API =================
export const getTransfers = async () => {
  const headers = await getAuthHeaders();
  const url = await withUserId(`${API_URL}/transfers`);
  const res = await fetch(url, { headers, cache: "no-store" });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || "Failed to fetch transfers");
  }
  return res.json();
};

export const createTransfer = async (data: {
  from_category_id: number;
  to_category_id: number;
  amount: number;
  note?: string;
  transfer_date: string;
}) => {
  const headers = await getAuthHeaders();
  const user_id = await getUserId();
  const res = await fetch(`${API_URL}/transfers`, {
    method: "POST",
    headers,
    body: JSON.stringify({ ...data, user_id }),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || "Failed to move money");
  }
  return res.json();
};

export const updateTransfer = async (
  id: number,
  data: {
    from_category_id: number;
    to_category_id: number;
    amount: number;
    note?: string;
    transfer_date: string;
  }
) => {
  const headers = await getAuthHeaders();
  const user_id = await getUserId();
  const res = await fetch(`${API_URL}/transfers/${id}`, {
    method: "PUT",
    headers,
    body: JSON.stringify({ ...data, user_id }),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || "Failed to update move");
  }
  return res.json();
};

export const deleteTransfer = async (id: number) => {
  const headers = await getAuthHeaders();
  const url = await withUserId(`${API_URL}/transfers/${id}`);
  const res = await fetch(url, { method: "DELETE", headers });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || "Failed to delete move");
  }
  return res.json();
};

// ================= CHAT API =================
export interface ChatAction {
  name: string;
  args: Record<string, any>;
  summary: string;
}

export const sendChat = async (
  message: string,
  history: { role: "user" | "assistant"; text: string }[],
  language: "id" | "en" = "id",
  appMode: "envelope" | "flexible" = "envelope",
  username: string = ""
) => {
  const headers = await getAuthHeaders();
  const user_id = await getUserId();
  const res = await fetch(`${API_URL}/chat`, {
    method: "POST",
    headers,
    body: JSON.stringify({ message, history, user_id, language, app_mode: appMode, username }),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || "Failed to send message");
  }
  return res.json();
};

export const executeChatActions = async (
  actions: ChatAction[],
  language: "id" | "en" = "id",
  appMode: "envelope" | "flexible" = "envelope"
) => {
  const headers = await getAuthHeaders();
  const user_id = await getUserId();
  const res = await fetch(`${API_URL}/chat/execute`, {
    method: "POST",
    headers,
    body: JSON.stringify({ actions, user_id, language, app_mode: appMode }),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || "Failed to run actions");
  }
  return res.json();
};

export interface DayTotal {
  date: string; // YYYY-MM-DD
  income: number;
  expense: number;
  count: number;
}

export interface CategoryTotal {
  name: string | null;
  total: number;
}

export interface MonthlyCalendar {
  year: number;
  month: number;
  totalIncome: number;
  totalExpense: number;
  net: number;
  days: DayTotal[];
  categories: { expense: CategoryTotal[]; income: CategoryTotal[] };
}

export const getMonthlyCalendar = async (year: number, month: number) => {
  const headers = await getAuthHeaders();
  const url = await withUserId(`${API_URL}/calendar?year=${year}&month=${month}`);
  const res = await fetch(url, { headers, cache: "no-store" });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || "Failed to fetch calendar");
  }
  return res.json();
};

export interface TreeData {
  scope: "month" | "year" | "all";
  year: number | null;
  month: number | null;
  income: number;
  expense: number;
  net: number;
  incomeCount: number;
  expenseCount: number;
}

export const getTree = async (scope: "month" | "year" | "all", year: number, month: number) => {
  const headers = await getAuthHeaders();
  const url = await withUserId(`${API_URL}/tree?scope=${scope}&year=${year}&month=${month}`);
  const res = await fetch(url, { headers, cache: "no-store" });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || "Failed to fetch tree");
  }
  return res.json();
};

// ================= SHARED WALLETS (DOMPET BERSAMA) =================
export interface SharedWallet {
  id: string;
  name: string;
  balance: number;
  created_by: string;
  created_at: string;
  role: "owner" | "member";
  invite_code: string | null;
  my_contributed: number;
  my_withdrawn: number;
  my_withdrawable: number;
  member_count?: number;
}

export interface SharedWalletTransaction {
  id: number;
  workspace_id: string;
  user_id: string;
  type: "contribute" | "withdraw" | "income" | "expense";
  title: string;
  amount: number;
  account_id?: number | null;
  account_name?: string | null;
  description?: string | null;
  transaction_date: string;
  created_at: string;
}

export interface SharedWalletDetail extends SharedWallet {
  members: {
    user_id: string;
    role: "owner" | "member";
    joined_at: string;
    total_contributed: number;
    total_withdrawn: number;
  }[];
  transactions: SharedWalletTransaction[];
}

export const getSharedWallets = async () => {
  const headers = await getAuthHeaders();
  const url = await withUserId(`${API_URL}/workspaces`);
  const res = await fetch(url, { headers, cache: "no-store" });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Gagal memuat dompet bersama");
  }
  return res.json() as Promise<{ success: boolean; data: SharedWallet[] }>;
};

export const createSharedWallet = async (name: string) => {
  const headers = await getAuthHeaders();
  const user_id = await getUserId();
  const res = await fetch(`${API_URL}/workspaces`, {
    method: "POST",
    headers,
    body: JSON.stringify({ user_id, name }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Gagal membuat dompet bersama");
  }
  return res.json() as Promise<{ success: boolean; data: SharedWallet }>;
};

export const joinSharedWallet = async (code: string) => {
  const headers = await getAuthHeaders();
  const user_id = await getUserId();
  const res = await fetch(`${API_URL}/workspaces/join`, {
    method: "POST",
    headers,
    body: JSON.stringify({ user_id, code }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Gagal bergabung ke dompet bersama");
  }
  return res.json();
};

export const getSharedWalletDetail = async (id: string) => {
  const headers = await getAuthHeaders();
  const url = await withUserId(`${API_URL}/workspaces/${id}`);
  const res = await fetch(url, { headers, cache: "no-store" });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Gagal memuat detail dompet bersama");
  }
  return res.json() as Promise<{ success: boolean; data: SharedWalletDetail }>;
};

export const contributeToSharedWallet = async (
  id: string,
  payload: { account_id: number; amount: number; title?: string; description?: string; transaction_date?: string }
) => {
  const headers = await getAuthHeaders();
  const user_id = await getUserId();
  const res = await fetch(`${API_URL}/workspaces/${id}/contribute`, {
    method: "POST",
    headers,
    body: JSON.stringify({ ...payload, user_id }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Gagal menyetor dana");
  }
  return res.json();
};

export const withdrawFromSharedWallet = async (
  id: string,
  payload: { account_id: number; amount: number; title?: string; description?: string; transaction_date?: string }
) => {
  const headers = await getAuthHeaders();
  const user_id = await getUserId();
  const res = await fetch(`${API_URL}/workspaces/${id}/withdraw`, {
    method: "POST",
    headers,
    body: JSON.stringify({ ...payload, user_id }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Gagal menarik dana");
  }
  return res.json();
};

export const createSharedWalletTransaction = async (
  id: string,
  payload: { type: "income" | "expense"; title: string; amount: number; description?: string; transaction_date?: string }
) => {
  const headers = await getAuthHeaders();
  const user_id = await getUserId();
  const res = await fetch(`${API_URL}/workspaces/${id}/transactions`, {
    method: "POST",
    headers,
    body: JSON.stringify({ ...payload, user_id }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Gagal mencatat transaksi");
  }
  return res.json();
};

export const updateSharedWalletTransaction = async (
  id: string,
  txId: number,
  payload: { type?: "income" | "expense"; title?: string; amount?: number; description?: string; transaction_date?: string }
) => {
  const headers = await getAuthHeaders();
  const user_id = await getUserId();
  const res = await fetch(`${API_URL}/workspaces/${id}/transactions/${txId}`, {
    method: "PUT",
    headers,
    body: JSON.stringify({ ...payload, user_id }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Gagal mengubah transaksi");
  }
  return res.json();
};

export const deleteSharedWalletTransaction = async (id: string, txId: number) => {
  const headers = await getAuthHeaders();
  const url = await withUserId(`${API_URL}/workspaces/${id}/transactions/${txId}`);
  const res = await fetch(url, { method: "DELETE", headers });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Gagal menghapus transaksi");
  }
  return res.json();
};

// ================= PROFILE PHOTO SYNC =================
export const getProfile = async () => {
  const headers = await getAuthHeaders();
  const url = await withUserId(`${API_URL}/profile`);
  const res = await fetch(url, { headers, cache: "no-store" });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Failed to load profile");
  }
  return res.json() as Promise<{
    success: boolean;
    data: {
      user_id: string;
      username: string | null;
      photo_url: string | null;
      language?: "id" | "en";
      hide_amounts?: boolean;
    };
  }>;
};

export const updateProfileSettings = async (payload: { language?: "id" | "en"; hide_amounts?: boolean }) => {
  const headers = await getAuthHeaders();
  const user_id = await getUserId();
  const res = await fetch(`${API_URL}/profile/settings`, {
    method: "PUT",
    headers,
    body: JSON.stringify({ ...payload, user_id }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Failed to save settings");
  }
  return res.json();
};

export const updateProfilePhoto = async (photoUrl: string) => {
  const headers = await getAuthHeaders();
  const user_id = await getUserId();
  const res = await fetch(`${API_URL}/profile/photo`, {
    method: "PUT",
    headers,
    body: JSON.stringify({ user_id, photo_url: photoUrl || null }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Failed to save profile photo");
  }
  return res.json();
};

// ================= PLANNING (KALENDER RENCANA) =================
export interface FinancialPlan {
  id: number;
  user_id: string;
  title: string;
  type: "income" | "expense";
  amount: number;
  category_id?: number | null;
  account_id?: number | null;
  plan_date: string;
  note?: string | null;
  category_name?: string | null;
  account_name?: string | null;
}

export interface MonthlyPlanResponse {
  year: number;
  month: number;
  plannedIncome: number;
  plannedExpense: number;
  remaining: number;
  plans: FinancialPlan[];
}

export const getMonthlyPlans = async (year: number, month: number) => {
  const headers = await getAuthHeaders();
  const url = await withUserId(`${API_URL}/planning?year=${year}&month=${month}`);
  const res = await fetch(url, { headers, cache: "no-store" });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Failed to load plans");
  }
  return res.json() as Promise<{ success: boolean; data: MonthlyPlanResponse }>;
};

export const createPlan = async (payload: {
  title: string;
  type: "income" | "expense";
  amount: number;
  plan_date: string;
  category_id?: number | null;
  account_id?: number | null;
  note?: string | null;
}) => {
  const headers = await getAuthHeaders();
  const user_id = await getUserId();
  const res = await fetch(`${API_URL}/planning`, {
    method: "POST",
    headers,
    body: JSON.stringify({ ...payload, user_id }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Failed to create plan");
  }
  return res.json() as Promise<{ success: boolean; data: FinancialPlan }>;
};

export const updatePlan = async (
  id: number,
  payload: Partial<{
    title: string;
    type: "income" | "expense";
    amount: number;
    plan_date: string;
    category_id: number | null;
    account_id: number | null;
    note: string | null;
  }>
) => {
  const headers = await getAuthHeaders();
  const user_id = await getUserId();
  const res = await fetch(`${API_URL}/planning/${id}`, {
    method: "PUT",
    headers,
    body: JSON.stringify({ ...payload, user_id }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Failed to update plan");
  }
  return res.json() as Promise<{ success: boolean; data: FinancialPlan }>;
};

export const deletePlan = async (id: number) => {
  const headers = await getAuthHeaders();
  const url = await withUserId(`${API_URL}/planning/${id}`);
  const res = await fetch(url, { method: "DELETE", headers });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Failed to delete plan");
  }
  return res.json();
};

export const saveProfile = async (username: string) => {
  const headers = await getAuthHeaders();
  const res = await fetch(`${API_URL}/profile`, {
    method: "PUT",
    headers,
    body: JSON.stringify({ username }),
  });
  if (!res.ok) throw new Error("Failed to save profile");
};

export const setPushDevice = async (fid: string, method: "POST" | "DELETE") => {
  const headers = await getAuthHeaders();
  const res = await fetch(`${API_URL}/push/device`, {
    method,
    headers,
    body: JSON.stringify({ fid }),
  });
  if (!res.ok) throw new Error("Gagal memperbarui notifikasi");
};