const crypto = require("crypto");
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
    transactions: txRes.rows,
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
    await assertMember(workspaceId, userId, client);

    const { rows: oldRows } = await client.query(
      `SELECT * FROM workspace_transactions WHERE id = $1 AND workspace_id = $2`,
      [txId, workspaceId]
    );
    const oldTx = oldRows[0];
    if (!oldTx) throw createHttpError(404, "Transaksi tidak ditemukan.");
    if (oldTx.user_id !== userId) {
      throw createHttpError(403, "Anda tidak bisa mengedit transaksi milik anggota lain.");
    }
    if (oldTx.type === "contribute" || oldTx.type === "withdraw") {
      throw createHttpError(400, "Transaksi setor/tarik tidak dapat diedit; silakan hapus jika ingin membatalkan.");
    }

    const newTitle = payload.title !== undefined ? String(payload.title).trim() : oldTx.title;
    const newAmount = payload.amount !== undefined ? Number(payload.amount) : Number(oldTx.amount);
    const newType = payload.type !== undefined ? payload.type : oldTx.type;
    const newDesc = payload.description !== undefined ? payload.description : oldTx.description;
    const newDate = payload.transaction_date || oldTx.transaction_date;

    if (!newTitle) throw createHttpError(400, "Judul wajib diisi.");
    if (!newAmount || isNaN(newAmount) || newAmount <= 0) throw createHttpError(400, "Nominal harus > 0.");

    const oldDelta = oldTx.type === "income" ? -Number(oldTx.amount) : Number(oldTx.amount);
    const newDelta = newType === "income" ? newAmount : -newAmount;
    await client.query(`UPDATE workspaces SET balance = balance + $1 WHERE id = $2`, [oldDelta + newDelta, workspaceId]);

    const { rows } = await client.query(
      `UPDATE workspace_transactions
       SET title = $1, amount = $2, type = $3, description = $4, transaction_date = $5
       WHERE id = $6 AND workspace_id = $7
       RETURNING *`,
      [newTitle, newAmount, newType, newDesc, newDate, txId, workspaceId]
    );
    return rows[0];
  });
};

const deleteTransaction = async (workspaceId, txId, userId) => {
  await ensureSchema();
  return runInTransaction(async (client) => {
    await assertMember(workspaceId, userId, client);

    const { rows } = await client.query(
      `SELECT * FROM workspace_transactions WHERE id = $1 AND workspace_id = $2`,
      [txId, workspaceId]
    );
    const tx = rows[0];
    if (!tx) throw createHttpError(404, "Transaksi tidak ditemukan.");
    if (tx.user_id !== userId) {
      throw createHttpError(403, "Anda tidak bisa menghapus transaksi milik anggota lain.");
    }

    const amt = Number(tx.amount);
    if (tx.type === "contribute") {
      await client.query(`UPDATE workspaces SET balance = balance - $1 WHERE id = $2`, [amt, workspaceId]);
      await client.query(
        `UPDATE workspace_contributions SET total_contributed = GREATEST(total_contributed - $3, 0) WHERE workspace_id = $1 AND user_id = $2`,
        [workspaceId, userId, amt]
      );
      if (tx.account_id) {
        await client.query(`UPDATE accounts SET current_balance = current_balance + $1 WHERE id = $2 AND user_id = $3`, [amt, tx.account_id, userId]);
      }
    } else if (tx.type === "withdraw") {
      await client.query(`UPDATE workspaces SET balance = balance + $1 WHERE id = $2`, [amt, workspaceId]);
      await client.query(
        `UPDATE workspace_contributions SET total_withdrawn = GREATEST(total_withdrawn - $3, 0) WHERE workspace_id = $1 AND user_id = $2`,
        [workspaceId, userId, amt]
      );
      if (tx.account_id) {
        await client.query(`UPDATE accounts SET current_balance = current_balance - $1 WHERE id = $2 AND user_id = $3`, [amt, tx.account_id, userId]);
      }
    } else {
      const revertDelta = tx.type === "income" ? -amt : amt;
      await client.query(`UPDATE workspaces SET balance = balance + $1 WHERE id = $2`, [revertDelta, workspaceId]);
    }

    await client.query(`DELETE FROM workspace_transactions WHERE id = $1`, [txId]);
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
