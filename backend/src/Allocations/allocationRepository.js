const pool = require("../config/db");

const ws = (w, u) =>
  `COALESCE($${w}::uuid, (SELECT id FROM workspaces WHERE created_by = $${u} AND is_personal))`;

const SELECT_WITH_ACCOUNT = `
  SELECT 
    al.*,
    json_build_object(
      'id', a.id,
      'name', a.name,
      'type', a.type,
      'current_balance', a.current_balance::numeric
    ) as account
  FROM allocations al
  JOIN accounts a ON al.account_id = a.id
`;

const findAllAllocations = async (userId, accountId = null, workspaceId = null) => {
  let query = `
    ${SELECT_WITH_ACCOUNT}
    WHERE al.workspace_id = ${ws(2, 1)}
  `;
  const params = [userId || "", workspaceId];

  if (accountId) {
    params.push(accountId);
    query += ` AND al.account_id = $${params.length}`;
  }

  query += ` ORDER BY al.id ASC`;
  const { rows } = await pool.query(query, params);
  return rows;
};

const findAllocationById = async (id, userId, workspaceId = null) => {
  const query = `
    ${SELECT_WITH_ACCOUNT}
    WHERE al.id = $1 AND al.workspace_id = ${ws(3, 2)}
  `;
  const { rows } = await pool.query(query, [id, userId || "", workspaceId]);
  return rows[0] || null;
};

// user_id = pembuat allocation, kepemilikan ditentukan oleh workspace_id
const createAllocation = async (data, workspaceId = null) => {
  const query = `
    INSERT INTO allocations (user_id, account_id, name, target_amount, current_balance, workspace_id)
    VALUES ($1, $2, $3, $4, $5, ${ws(6, 7)})
    RETURNING id
  `;
  const { rows } = await pool.query(query, [
    data.user_id,
    data.account_id,
    data.name,
    data.target_amount || 0,
    data.current_balance || 0,
    workspaceId,
    data.user_id,
  ]);
  return await findAllocationById(rows[0].id, data.user_id, workspaceId);
};

const updateAllocation = async (id, userId, data, workspaceId = null) => {
  const query = `
    UPDATE allocations
    SET name = COALESCE($1, name),
        account_id = COALESCE($2, account_id),
        target_amount = COALESCE($3, target_amount),
        updated_at = NOW()
    WHERE id = $4 AND workspace_id = ${ws(6, 5)}
    RETURNING id
  `;
  const { rows } = await pool.query(query, [
    data.name,
    data.account_id,
    data.target_amount,
    id,
    userId || "",
    workspaceId,
  ]);
  if (!rows[0]) return null;
  return await findAllocationById(id, userId, workspaceId);
};

// Dipakai modul Transactions/Transfer (tahap berikutnya). Validasi workspace dilakukan di sana.
const updateAllocationBalance = async (id, amountDelta, client = pool) => {
  const query = `
    UPDATE allocations
    SET current_balance = current_balance + $1,
        updated_at = NOW()
    WHERE id = $2
    RETURNING *
  `;
  const { rows } = await client.query(query, [amountDelta, id]);
  return rows[0] || null;
};

const deleteAllocation = async (id, userId, workspaceId = null) => {
  const query = `
    DELETE FROM allocations
    WHERE id = $1 AND workspace_id = ${ws(3, 2)}
    RETURNING *
  `;
  const { rows } = await pool.query(query, [id, userId || "", workspaceId]);
  return rows[0] || null;
};

// Pastikan akun berada di workspace yang sama dengan allocation
const accountBelongsToWorkspace = async (accountId, userId, workspaceId = null) => {
  const query = `SELECT 1 FROM accounts WHERE id = $1 AND workspace_id = ${ws(3, 2)}`;
  const { rows } = await pool.query(query, [accountId, userId || "", workspaceId]);
  return rows.length > 0;
};

module.exports = {
  findAllAllocations,
  findAllocationById,
  createAllocation,
  updateAllocation,
  updateAllocationBalance,
  deleteAllocation,
  accountBelongsToWorkspace,
};