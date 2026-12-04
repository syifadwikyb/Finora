const crypto = require("crypto");
const withUserNames = require("../config/userNames")
const pool = require("../config/db");

const createHttpError = (statusCode, message) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

const formatRupiah = (v) => `Rp ${Number(v || 0).toLocaleString("id-ID")}`;

let schemaReady = false;
const ensureSchema = async () => {
  if (schemaReady) return;
  await pool.query(`
    ALTER TABLE workspaces ADD COLUMN IF NOT EXISTS balance numeric NOT NULL DEFAULT 0;
    CREATE TABLE IF NOT EXISTS workspace_contributions (
      workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
      user_id text NOT NULL,
      total_contributed numeric NOT NULL DEFAULT 0,
      total_withdrawn numeric NOT NULL DEFAULT 0,
      updated_at timestamptz NOT NULL DEFAULT now(),
      PRIMARY KEY (workspace_id, user_id)
    );
    CREATE TABLE IF NOT EXISTS workspace_transactions (
      id serial PRIMARY KEY,
      workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
      user_id text NOT NULL,
      type text NOT NULL CHECK (type IN ('contribute', 'withdraw', 'income', 'expense')),
      title text NOT NULL,
      amount numeric NOT NULL CHECK (amount > 0),
      account_id integer REFERENCES accounts(id) ON DELETE SET NULL,
      description text,
      transaction_date date NOT NULL DEFAULT CURRENT_DATE,
      created_at timestamptz NOT NULL DEFAULT now()
    );
  `);
  schemaReady = true;
};

const generateInviteCode = () => {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.randomBytes(6);
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars[bytes[i] % chars.length];
  }
  return code;
};

const runInTransaction = async (cb) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const res = await cb(client);
    await client.query("COMMIT");
    return res;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
};

const assertMember = async (workspaceId, userId, client = pool) => {
  const { rows } = await client.query(
    `SELECT wm.role, w.id, w.name, w.balance::numeric, w.created_by, w.is_personal
     FROM workspace_members wm
     JOIN workspaces w ON w.id = wm.workspace_id
     WHERE wm.workspace_id = $1 AND wm.user_id = $2`,
    [workspaceId, userId]
  );
  if (!rows[0]) {
    throw createHttpError(403, "Anda bukan anggota dompet bersama ini.");
  }
  return rows[0];
};

// Kunci dompet agar dua permintaan bersamaan tidak saling menimpa
const lockWallet = (client, id) =>
  client.query("SELECT 1 FROM workspaces WHERE id = $1 FOR UPDATE", [id]);

// Dipanggil sebelum uang KELUAR dari rekening
const assertAccountCanPay = async (client, accountId, userId, amount) => {
  const { rows } = await client.query(
    `SELECT COALESCE(a.current_balance, 0) + COALESCE((SELECT SUM(c.current_balance) FROM categories c WHERE c.account_id = a.id), 0) AS total,
            EXISTS (SELECT 1 FROM categories c WHERE c.account_id = a.id AND c.current_balance < 0) AS has_minus
     FROM accounts a WHERE a.id = $1 AND a.user_id = $2 FOR UPDATE`,
    [accountId, userId]
  );
  if (!rows[0]) throw createHttpError(404, "Rekening pribadi tidak ditemukan.");
  if (rows[0].has_minus) throw createHttpError(400, "Ada kategori minus di rekening ini. Lunasi dulu.");
  if (amount > Number(rows[0].total)) throw createHttpError(400, "Saldo rekening tidak cukup.");
};

// diff = perubahan nominal (hapus = -nominal lama)
const applyChange = async (client, tx, diff) => {
  const isIn = tx.type === "contribute" || tx.type === "income";
  const walletDiff = isIn ? diff : -diff;

  if (tx.type === "contribute" || tx.type === "withdraw") {
    if (!tx.account_id) throw createHttpError(400, "Rekening transaksi ini sudah dihapus.");
    const accountDiff = -walletDiff;
    if (accountDiff < 0) await assertAccountCanPay(client, tx.account_id, tx.user_id, -accountDiff);
    await client.query(
      "UPDATE accounts SET current_balance = current_balance + $1, updated_at = NOW() WHERE id = $2 AND user_id = $3",
      [accountDiff, tx.account_id, tx.user_id]
    );
    const column = tx.type === "contribute" ? "total_contributed" : "total_withdrawn";
    await client.query(
      `UPDATE workspace_contributions SET ${column} = ${column} + $3, updated_at = NOW() WHERE workspace_id = $1 AND user_id = $2`,
      [tx.workspace_id, tx.user_id, diff]
    );
  }

  await client.query("UPDATE workspaces SET balance = balance + $1 WHERE id = $2", [walletDiff, tx.workspace_id]);

  const { rows } = await client.query(
    `SELECT w.balance, COALESCE(c.total_contributed - c.total_withdrawn, 0) AS net
     FROM workspaces w
     LEFT JOIN workspace_contributions c ON c.workspace_id = w.id AND c.user_id = $2
     WHERE w.id = $1`,
    [tx.workspace_id, tx.user_id]
  );
  // Error di sini membatalkan seluruh perubahan (rollback)
  if (Number(rows[0].balance) < 0 || Number(rows[0].net) < 0) {
    throw createHttpError(400, "Tidak bisa: dana ini sudah ditarik atau terpakai.");
  }
};

const findOwnTx = async (client, workspaceId, txId, userId) => {
  await assertMember(workspaceId, userId, client);
  await lockWallet(client, workspaceId);
  const { rows } = await client.query(
    "SELECT * FROM workspace_transactions WHERE id = $1 AND workspace_id = $2",
    [txId, workspaceId]
  );
  if (!rows[0]) throw createHttpError(404, "Transaksi tidak ditemukan.");
  if (rows[0].user_id !== userId) throw createHttpError(403, "Ini transaksi milik anggota lain.");
  return rows[0];
};

const listWorkspaces = async (userId) => {
  await ensureSchema();
  const { rows } = await pool.query(
    `SELECT
       w.id,
       w.name,
       w.balance::numeric,
       w.created_by,
       w.created_at,
       wm.role,
       COALESCE(wc.total_contributed, 0)::numeric AS my_contributed,
       COALESCE(wc.total_withdrawn, 0)::numeric AS my_withdrawn,
       GREATEST(COALESCE(wc.total_contributed, 0) - COALESCE(wc.total_withdrawn, 0), 0)::numeric AS my_withdrawable,
       (
         SELECT wi.code
         FROM workspace_invites wi
         WHERE wi.workspace_id = w.id AND wi.expires_at > NOW()
         ORDER BY wi.expires_at DESC
         LIMIT 1
       ) AS invite_code,
       (SELECT COUNT(*)::int FROM workspace_members m WHERE m.workspace_id = w.id) AS member_count
     FROM workspace_members wm
     JOIN workspaces w ON w.id = wm.workspace_id
     LEFT JOIN workspace_contributions wc ON wc.workspace_id = w.id AND wc.user_id = wm.user_id
     WHERE wm.user_id = $1 AND w.is_personal = false
     ORDER BY w.created_at DESC`,
    [userId]
  );
  return rows;
};

const createWorkspace = async (userId, name) => {
  await ensureSchema();
  if (!name || !String(name).trim()) {
    throw createHttpError(400, "Nama dompet bersama wajib diisi.");
  }

  return runInTransaction(async (client) => {
    const { rows: wsRows } = await client.query(
      `INSERT INTO workspaces (name, mode, is_personal, created_by, balance)
       VALUES ($1, 'flexible', false, $2, 0)
       RETURNING id, name, balance::numeric, created_by, created_at`,
      [String(name).trim(), userId]
    );
    const workspace = wsRows[0];

    await client.query(
      `INSERT INTO workspace_members (workspace_id, user_id, role)
       VALUES ($1, $2, 'owner')`,
      [workspace.id, userId]
    );

    const code = generateInviteCode();
    await client.query(
      `INSERT INTO workspace_invites (code, workspace_id, created_by, expires_at)
       VALUES ($1, $2, $3, NOW() + INTERVAL '30 days')`,
      [code, workspace.id, userId]
    );

    return {
      ...workspace,
      role: "owner",
      invite_code: code,
      my_contributed: 0,
      my_withdrawn: 0,
      my_withdrawable: 0,
      member_count: 1,
    };
  });
};

const joinWorkspace = async (userId, code) => {
  await ensureSchema();
  const cleanCode = String(code || "").trim().toUpperCase();
  if (!cleanCode) {
    throw createHttpError(400, "Kode undangan wajib diisi.");
  }

  return runInTransaction(async (client) => {
    const { rows: inviteRows } = await client.query(
      `SELECT wi.code, wi.workspace_id, wi.expires_at, w.name
       FROM workspace_invites wi
       JOIN workspaces w ON w.id = wi.workspace_id
       WHERE UPPER(wi.code) = $1`,
      [cleanCode]
    );
    const invite = inviteRows[0];
    if (!invite) {
      throw createHttpError(404, "Kode dompet bersama tidak ditemukan.");
    }
    if (new Date(invite.expires_at) < new Date()) {
      throw createHttpError(400, "Kode dompet bersama sudah kedaluwarsa.");
    }

    await client.query(
      `INSERT INTO workspace_members (workspace_id, user_id, role)
       VALUES ($1, $2, 'member')
       ON CONFLICT (workspace_id, user_id) DO NOTHING`,
      [invite.workspace_id, userId]
    );

    return { workspace_id: invite.workspace_id, name: invite.name };
  });
};

const getWorkspaceDetail = async (workspaceId, userId) => {
  await ensureSchema();
  const ws = await assertMember(workspaceId, userId);

  const [membersRes, txRes, inviteRes, contribRes] = await Promise.all([
    pool.query(
      `SELECT wm.user_id, wm.role, wm.joined_at,
              COALESCE(wc.total_contributed, 0)::numeric AS total_contributed,
              COALESCE(wc.total_withdrawn, 0)::numeric AS total_withdrawn
       FROM workspace_members wm
       LEFT JOIN workspace_contributions wc ON wc.workspace_id = wm.workspace_id AND wc.user_id = wm.user_id
       WHERE wm.workspace_id = $1
       ORDER BY wm.joined_at ASC`,
      [workspaceId]
    ),
    pool.query(
      `SELECT wt.*, a.name AS account_name
       FROM workspace_transactions wt
       LEFT JOIN accounts a ON a.id = wt.account_id
       WHERE wt.workspace_id = $1
       ORDER BY wt.transaction_date DESC, wt.id DESC`,
      [workspaceId]
    ),
    pool.query(
      `SELECT code, expires_at FROM workspace_invites
       WHERE workspace_id = $1 AND expires_at > NOW()
       ORDER BY expires_at DESC LIMIT 1`,
      [workspaceId]
    ),
    pool.query(
      `SELECT COALESCE(total_contributed, 0)::numeric AS total_contributed,
              COALESCE(total_withdrawn, 0)::numeric AS total_withdrawn
       FROM workspace_contributions
       WHERE workspace_id = $1 AND user_id = $2`,
      [workspaceId, userId]
    ),
  ]);

  const myContrib = contribRes.rows[0] || { total_contributed: 0, total_withdrawn: 0 };
  const myWithdrawable = Math.max(Number(myContrib.total_contributed) - Number(myContrib.total_withdrawn), 0);

  return {
    ...ws,
    invite_code: inviteRes.rows[0]?.code || null,
    my_contributed: Number(myContrib.total_contributed),
    my_withdrawn: Number(myContrib.total_withdrawn),
    my_withdrawable: myWithdrawable,
    members: membersRes.rows,
    transactions: await withUserNames(txRes.rows),
  };
};

const contribute = async (workspaceId, userId, payload) => {
  await ensureSchema();
  const amount = Number(payload.amount);
  const accountId = Number(payload.account_id);
  const title = payload.title ? String(payload.title).trim() : "Setor ke Dompet Bersama";
  const txDate = payload.transaction_date || new Date().toISOString().split("T")[0];

  if (!amount || isNaN(amount) || amount <= 0) {
    throw createHttpError(400, "Nominal harus lebih besar dari 0.");
  }
  if (!accountId) {
    throw createHttpError(400, "Rekening sumber wajib dipilih.");
  }

  return runInTransaction(async (client) => {
    await assertMember(workspaceId, userId, client);
    await lockWallet(client, workspaceId);
    await assertAccountCanPay(client, accountId, userId, amount);

    const { rows: accRows } = await client.query(
      `UPDATE accounts
       SET current_balance = current_balance - $1, updated_at = NOW()
       WHERE id = $2 AND user_id = $3
       RETURNING id, name, current_balance::numeric`,
      [amount, accountId, userId]
    );
    if (!accRows[0]) {
      throw createHttpError(404, "Rekening pribadi tidak ditemukan.");
    }

    await client.query(
      `UPDATE workspaces SET balance = balance + $1 WHERE id = $2`,
      [amount, workspaceId]
    );

    await client.query(
      `INSERT INTO workspace_contributions (workspace_id, user_id, total_contributed, total_withdrawn, updated_at)
       VALUES ($1, $2, $3, 0, NOW())
       ON CONFLICT (workspace_id, user_id)
       DO UPDATE SET total_contributed = workspace_contributions.total_contributed + $3, updated_at = NOW()`,
      [workspaceId, userId, amount]
    );

    const { rows: txRows } = await client.query(
      `INSERT INTO workspace_transactions (workspace_id, user_id, type, title, amount, account_id, description, transaction_date)
       VALUES ($1, $2, 'contribute', $3, $4, $5, $6, $7)
       RETURNING *`,
      [workspaceId, userId, title, amount, accountId, payload.description || null, txDate]
    );

    return txRows[0];
  });
};

const withdraw = async (workspaceId, userId, payload) => {
  await ensureSchema();
  const amount = Number(payload.amount);
  const accountId = Number(payload.account_id);
  const title = payload.title ? String(payload.title).trim() : "Tarik Dana ke Rekening";
  const txDate = payload.transaction_date || new Date().toISOString().split("T")[0];

  if (!amount || isNaN(amount) || amount <= 0) {
    throw createHttpError(400, "Nominal harus lebih besar dari 0.");
  }
  if (!accountId) {
    throw createHttpError(400, "Rekening tujuan wajib dipilih.");
  }

  return runInTransaction(async (client) => {
    await lockWallet(client, workspaceId);
    const ws = await assertMember(workspaceId, userId, client);

    const { rows: contribRows } = await client.query(
      `SELECT COALESCE(total_contributed, 0)::numeric AS total_contributed,
              COALESCE(total_withdrawn, 0)::numeric AS total_withdrawn
       FROM workspace_contributions
       WHERE workspace_id = $1 AND user_id = $2`,
      [workspaceId, userId]
    );
    const contrib = contribRows[0] || { total_contributed: 0, total_withdrawn: 0 };
    const maxWithdrawable = Math.max(Number(contrib.total_contributed) - Number(contrib.total_withdrawn), 0);

    if (amount > maxWithdrawable) {
      throw createHttpError(
        400,
        `Penarikan melebihi batas kontribusi Anda. Maksimal yang bisa ditarik kembali: ${formatRupiah(maxWithdrawable)}.`
      );
    }

    if (amount > Number(ws.balance)) {
      throw createHttpError(
        400,
        `Saldo dompet bersama tidak mencukupi. Tersedia: ${formatRupiah(ws.balance)}.`
      );
    }

    const { rows: accRows } = await client.query(
      `UPDATE accounts
       SET current_balance = current_balance + $1, updated_at = NOW()
       WHERE id = $2 AND user_id = $3
       RETURNING id, name, current_balance::numeric`,
      [amount, accountId, userId]
    );
    if (!accRows[0]) {
      throw createHttpError(404, "Rekening tujuan tidak ditemukan.");
    }

    await client.query(
      `UPDATE workspaces SET balance = balance - $1 WHERE id = $2`,
      [amount, workspaceId]
    );

    await client.query(
      `UPDATE workspace_contributions
       SET total_withdrawn = total_withdrawn + $3, updated_at = NOW()
       WHERE workspace_id = $1 AND user_id = $2`,
      [workspaceId, userId, amount]
    );

    const { rows: txRows } = await client.query(
      `INSERT INTO workspace_transactions (workspace_id, user_id, type, title, amount, account_id, description, transaction_date)
       VALUES ($1, $2, 'withdraw', $3, $4, $5, $6, $7)
       RETURNING *`,
      [workspaceId, userId, title, amount, accountId, payload.description || null, txDate]
    );

    return txRows[0];
  });
};

const createTransaction = async (workspaceId, userId, payload) => {
  await ensureSchema();
  const amount = Number(payload.amount);
  const type = payload.type;
  const title = payload.title ? String(payload.title).trim() : "";
  const txDate = payload.transaction_date || new Date().toISOString().split("T")[0];

  if (!title) throw createHttpError(400, "Judul transaksi wajib diisi.");
  if (!amount || isNaN(amount) || amount <= 0) throw createHttpError(400, "Nominal harus lebih besar dari 0.");
  if (!["income", "expense"].includes(type)) throw createHttpError(400, "Tipe harus income atau expense.");

  return runInTransaction(async (client) => {
    const ws = await assertMember(workspaceId, userId, client);
    if (type === "expense" && amount > Number(ws.balance)) {
      throw createHttpError(400, `Saldo dompet bersama tidak cukup. Tersedia: ${formatRupiah(ws.balance)}.`);
    }

    const delta = type === "income" ? amount : -amount;
    await client.query(`UPDATE workspaces SET balance = balance + $1 WHERE id = $2`, [delta, workspaceId]);

    const { rows } = await client.query(
      `INSERT INTO workspace_transactions (workspace_id, user_id, type, title, amount, description, transaction_date)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [workspaceId, userId, type, title, amount, payload.description || null, txDate]
    );
    return rows[0];
  });
};

const updateTransaction = async (workspaceId, txId, userId, payload) => {
  await ensureSchema();
  return runInTransaction(async (client) => {
    const old = await findOwnTx(client, workspaceId, txId, userId);
    const title = payload.title !== undefined ? String(payload.title).trim() : old.title;
    const amount = payload.amount !== undefined ? Number(payload.amount) : Number(old.amount);
    if (!title) throw createHttpError(400, "Judul wajib diisi.");
    if (!Number.isFinite(amount) || amount <= 0) throw createHttpError(400, "Nominal harus > 0.");

    const diff = amount - Number(old.amount);
    if (diff !== 0) await applyChange(client, old, diff);

    const { rows } = await client.query(
      "UPDATE workspace_transactions SET title = $1, amount = $2 WHERE id = $3 RETURNING *",
      [title, amount, old.id]
    );
    return rows[0];
  });
};

const deleteTransaction = async (workspaceId, txId, userId) => {
  await ensureSchema();
  return runInTransaction(async (client) => {
    const old = await findOwnTx(client, workspaceId, txId, userId);
    await applyChange(client, old, -Number(old.amount));
    await client.query("DELETE FROM workspace_transactions WHERE id = $1", [old.id]);
    return { deleted: true };
  });
};

module.exports = {
  listWorkspaces,
  createWorkspace,
  joinWorkspace,
  getWorkspaceDetail,
  contribute,
  withdraw,
  createTransaction,
  updateTransaction,
  deleteTransaction,
};
