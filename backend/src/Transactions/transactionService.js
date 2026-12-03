const pool = require("../config/db");
const transactionRepository = require("./transactionRepository");
const categoryRepository = require("../Categories/categoryRepository");
const accountRepository = require("../Accounts/accountRepository");

const TRANSACTION_TYPE = Object.freeze({
  INCOME: "income",
  EXPENSE: "expense",
});

const BALANCE_MODE = Object.freeze({ ENVELOPE: "envelope", FLEXIBLE: "flexible" });
const normalizeMode = (m) => (m === BALANCE_MODE.FLEXIBLE ? BALANCE_MODE.FLEXIBLE : BALANCE_MODE.ENVELOPE);

const createHttpError = (statusCode, message) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const formatRupiah = (value) => `Rp ${Number(value).toLocaleString("id-ID")}`;

const assertValidTransactionId = (transactionId) => {
  if (!transactionId || isNaN(transactionId)) {
    throw createHttpError(400, "Invalid transaction ID");
  }
};

const assertValidAmount = (amount) => {
  if (isNaN(amount) || amount <= 0) {
    throw createHttpError(400, "Amount must be greater than 0");
  }
};

const assertValidType = (type) => {
  if (!Object.values(TRANSACTION_TYPE).includes(type)) {
    throw createHttpError(400, "Type must be either income or expense");
  }
};

const runInTransaction = async (callback) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await callback(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

const summarizeAllocations = (totalAmount, allocations) => {
  const validAllocations = (Array.isArray(allocations) ? allocations : [])
    .map((item) => ({ category_id: item.category_id, amount: Number(item.amount) || 0 }))
    .filter((item) => item.amount > 0 && item.category_id);

  const allocatedTotal = validAllocations.reduce((sum, item) => sum + item.amount, 0);

  return {
    validAllocations,
    remainingAmount: totalAmount - allocatedTotal,
  };
};

const decreaseBalance = async (client, categoryId, userId, amount, context, lang = "id") => {
  if (!categoryId || amount <= 0) return;

  const updatedCategory = await categoryRepository.decreaseCategoryBalance(categoryId, amount, client);
  if (updatedCategory) return;

  const category = await categoryRepository.findCategoryById(categoryId, userId, client);
  if (!category) {
    throw createHttpError(404, lang === "id" ? "Kategori tidak ditemukan." : "Category not found.");
  }

  const isReverse = context === "deleting" || context === "updating";
  if (lang === "id") {
    const msg = isReverse
      ? `Pemasukan ini tidak bisa ${context === "deleting" ? "dihapus" : "diubah"} karena sebagian dananya di "${category.name}" sudah terpakai. Hapus atau sesuaikan pengeluaran/transfer terkait terlebih dahulu. (Tersedia: ${formatRupiah(category.current_balance)}, dibutuhkan: ${formatRupiah(amount)}).`
      : `Saldo di "${category.name}" tidak mencukupi. Tersedia: ${formatRupiah(category.current_balance)}, dibutuhkan: ${formatRupiah(amount)}.`;
    throw createHttpError(400, msg);
  }

  const msgEn = isReverse
    ? `Cannot ${context === "deleting" ? "delete" : "update"} this income because part of the funds in "${category.name}" have already been used. Please delete or adjust related expenses/transfers first. (Available: ${formatRupiah(category.current_balance)}, required: ${formatRupiah(amount)}).`
    : `Insufficient balance in "${category.name}". Available: ${formatRupiah(category.current_balance)}, required: ${formatRupiah(amount)}.`;
  throw createHttpError(400, msgEn);
};

const applyTransactionEffect = async (client, { type, amount, categoryId, accountId, allocations, mode }, userId) => {
  // Mode Bebas: kategori hanya label, langsung ubah saldo akun (boleh minus)
  if (mode === BALANCE_MODE.FLEXIBLE) {
    if (!accountId) throw createHttpError(400, "Account is required");
    const delta = type === TRANSACTION_TYPE.INCOME ? amount : -amount;
    await accountRepository.updateAccountBalance(accountId, delta, client);
    return;
  }

  // Ambil detail kategori untuk mengetahui apakah kategori ini punya akun spesifik
  const category = categoryId ? await categoryRepository.findCategoryById(categoryId, userId, client) : null;
  const isCategoryAccountBound = category && category.account_id && (!accountId || Number(category.account_id) === Number(accountId));

  if (type === TRANSACTION_TYPE.INCOME) {
    const { validAllocations, remainingAmount } = summarizeAllocations(amount, allocations);

    // Jika ada alokasi split
    for (const allocation of validAllocations) {
      await categoryRepository.updateCategoryBalance(allocation.category_id, allocation.amount, client);
    }

    if (remainingAmount > 0) {
      if (isCategoryAccountBound && categoryId) {
        // Mode Amplop: sisa masuk ke kategori amplop
        await categoryRepository.updateCategoryBalance(categoryId, remainingAmount, client);
      } else if (accountId) {
        // Mode Fleksibel: langsung menambah saldo akun fisik
        await accountRepository.updateAccountBalance(accountId, remainingAmount, client);
      }
    }
    return;
  }

  if (type === TRANSACTION_TYPE.EXPENSE) {
    if (isCategoryAccountBound && categoryId) {
      // Mode Amplop: akun sama dengan kategori -> kurangi saldo kategori amplop
      await decreaseBalance(client, categoryId, userId, amount, "this expense");
    } else if (accountId) {
      // Mode Fleksibel: akun berbeda dari kategori atau kategori universal -> potong saldo akun fisik yang dipilih!
      await accountRepository.updateAccountBalance(accountId, -amount, client);
    }
  }
};

const reverseTransactionEffect = async (client, transaction, userId, action, lang = "id") => {
  const amount = Number(transaction.amount);
  const categoryId = transaction.category_id;
  const accountId = transaction.account_id;

  if (transaction.balance_mode === BALANCE_MODE.FLEXIBLE) {
    if (accountId) {
      const delta = transaction.type === TRANSACTION_TYPE.INCOME ? -amount : amount;
      await accountRepository.updateAccountBalance(accountId, delta, client);
    }
    return;
  }

  const category = categoryId ? await categoryRepository.findCategoryById(categoryId, userId, client) : null;
  const isCategoryAccountBound = category && category.account_id && (!accountId || Number(category.account_id) === Number(accountId));

  if (transaction.type === TRANSACTION_TYPE.INCOME) {
    const { validAllocations, remainingAmount } = summarizeAllocations(amount, transaction.allocations);
    const context = `${action} (the funds have already been used)`;

    for (const allocation of validAllocations) {
      await decreaseBalance(client, allocation.category_id, userId, allocation.amount, action, lang);
    }

    if (remainingAmount > 0) {
      if (isCategoryAccountBound && categoryId) {
        await decreaseBalance(client, categoryId, userId, remainingAmount, action, lang);
      } else if (accountId) {
        await accountRepository.updateAccountBalance(accountId, -remainingAmount, client);
      }
    }
    return;
  }

  if (transaction.type === TRANSACTION_TYPE.EXPENSE) {
    if (isCategoryAccountBound && categoryId) {
      await categoryRepository.updateCategoryBalance(categoryId, amount, client);
    } else if (accountId) {
      await accountRepository.updateAccountBalance(accountId, amount, client);
    }
  }
};

const getAllTransactions = async (userId, filters = {}) => {
  return await transactionRepository.findAllTransactions(userId, filters);
};

const getTransactionById = async (transactionId, userId) => {
  assertValidTransactionId(transactionId);

  const transaction = await transactionRepository.findTransactionById(transactionId, userId);
  if (!transaction) {
    throw createHttpError(404, "Transaction not found");
  }

  return transaction;
};

const createTransaction = async (payload) => {
  if (!payload.user_id) {
    throw createHttpError(400, "User ID is required");
  }

  if (!payload.title || typeof payload.title !== "string" || payload.title.trim() === "") {
    throw createHttpError(400, "Judul transaksi wajib diisi");
  }

  const amount = Number(payload.amount);
  assertValidAmount(amount);
  assertValidType(payload.type);

  if (!payload.transaction_date) {
    throw createHttpError(400, "Transaction date is required");
  }

  if (!payload.category_id) {
    throw createHttpError(400, "Category is required");
  }

  const primaryCategory = await categoryRepository.findCategoryById(payload.category_id, payload.user_id);
  if (!primaryCategory) {
    throw createHttpError(404, "Category not found");
  }

  // Akun simpanan diambil dari payload, atau dari kategori utama.
  const resolvedAccountId = payload.account_id
    ? Number(payload.account_id)
    : primaryCategory.account_id
      ? Number(primaryCategory.account_id)
      : null;

  const mode = normalizeMode(payload.balance_mode);
  const isIncome = payload.type === TRANSACTION_TYPE.INCOME;
  const allocations =
    mode === BALANCE_MODE.ENVELOPE && isIncome && Array.isArray(payload.allocations) ? payload.allocations : [];

  return runInTransaction(async (client) => {
    const createdTransaction = await transactionRepository.createTransaction(
      {
        title: payload.title.trim(),
        amount,
        type: payload.type,
        category_id: Number(payload.category_id),
        account_id: resolvedAccountId,
        allocation_id: null,
        description: payload.description ? String(payload.description).trim() : null,
        allocations: isIncome && allocations.length > 0 ? allocations : null,
        transaction_date: payload.transaction_date,
        user_id: payload.user_id,
        balance_mode: mode,
      },
      client
    );

    await applyTransactionEffect(
      client,
      { type: payload.type, amount, categoryId: primaryCategory.id, accountId: resolvedAccountId, allocations, mode },
      payload.user_id
    );

    return createdTransaction;
  });
};

const updateTransaction = async (transactionId, userId, payload, lang = "id") => {
  assertValidTransactionId(transactionId);

  const existingTransaction = await transactionRepository.findTransactionById(transactionId, userId);
  if (!existingTransaction) {
    throw createHttpError(404, "Transaction not found");
  }

  const title = payload.title !== undefined ? payload.title : existingTransaction.title;
  const amount = payload.amount !== undefined ? Number(payload.amount) : Number(existingTransaction.amount);
  const type = payload.type !== undefined ? payload.type : existingTransaction.type;
  const categoryId =
    payload.category_id !== undefined ? Number(payload.category_id) : existingTransaction.category_id;

  assertValidAmount(amount);
  assertValidType(type);

  const mode =
    payload.balance_mode !== undefined
      ? normalizeMode(payload.balance_mode)
      : normalizeMode(existingTransaction.balance_mode);

  let accountId =
    payload.account_id !== undefined
      ? payload.account_id
        ? Number(payload.account_id)
        : null
      : existingTransaction.account_id;

  if (mode === BALANCE_MODE.ENVELOPE && categoryId && !payload.account_id) {
    const category = await categoryRepository.findCategoryById(categoryId, userId);
    if (category && category.account_id) {
      accountId = Number(category.account_id);
    }
  }

  // Alokasi baru hanya berlaku untuk income; bila tidak dikirim, pakai alokasi lama.
  const newAllocations =
    type === TRANSACTION_TYPE.INCOME
      ? Array.isArray(payload.allocations)
        ? payload.allocations
        : payload.allocations !== undefined
          ? []
          : Array.isArray(existingTransaction.allocations)
            ? existingTransaction.allocations
            : []
      : null;

  const transactionChanges = {
    title: title.trim(),
    amount,
    type,
    category_id: categoryId,
    account_id: accountId,
    allocation_id: null,
    description:
      payload.description !== undefined
        ? payload.description
          ? String(payload.description).trim()
          : null
        : existingTransaction.description,
    allocations: newAllocations,
    transaction_date: payload.transaction_date || existingTransaction.transaction_date,
    balance_mode: mode,
  };

  return runInTransaction(async (client) => {
    // 1. Batalkan efek saldo transaksi lama
    await reverseTransactionEffect(client, existingTransaction, userId, "updating", lang);

    // 2. Simpan perubahan transaksi
    const updatedTransaction = await transactionRepository.updateTransaction(
      transactionId,
      userId,
      transactionChanges,
      client
    );

    // 3. Terapkan efek saldo yang baru
    await applyTransactionEffect(
      client,
      { type, amount, categoryId, accountId, allocations: newAllocations, mode },
      userId
    );

    return updatedTransaction;
  });
};

const deleteTransaction = async (transactionId, userId, lang = "id") => {
  assertValidTransactionId(transactionId);

  const existingTransaction = await transactionRepository.findTransactionById(transactionId, userId);
  if (!existingTransaction) {
    throw createHttpError(404, lang === "id" ? "Transaksi tidak ditemukan." : "Transaction not found.");
  }

  return runInTransaction(async (client) => {
    await reverseTransactionEffect(client, existingTransaction, userId, "deleting", lang);

    return transactionRepository.deleteTransaction(transactionId, userId, client);
  });
};

module.exports = {
  getAllTransactions,
  getTransactionById,
  createTransaction,
  updateTransaction,
  deleteTransaction,
};