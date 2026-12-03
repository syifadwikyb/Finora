const pool = require("../config/db");

const findAllAccounts = async (userId, workspaceId = null) => {
  const query = `
    SELECT 
      a.id,
      a.user_id,
      a.name,
      a.type,
      a.account_number,
      (COALESCE(a.current_balance, 0) + COALESCE((SELECT SUM(c.current_balance) FROM categories c WHERE c.account_id = a.id), 0))::numeric as current_balance,
      a.created_at,
      a.updated_at,
      COALESCE(
        (SELECT json_agg(
          json_build_object(
            'id', c.id,
            'name', c.name,
            'current_balance', c.current_balance::numeric
          )
        ) FROM categories c WHERE c.account_id = a.id),
        '[]'::json
      ) as categories
    FROM accounts a
    WHERE a.workspace_id = COALESCE($2::uuid, (SELECT id FROM workspaces WHERE created_by = $1 AND is_personal))
    ORDER BY a.id ASC
  `;
  const { rows } = await pool.query(query, [userId, workspaceId]);
  return rows;
};

const findAccountById = async (id, userId, workspaceId = null) => {
  const query = `
    SELECT 
      a.id,
      a.user_id,
      a.name,
      a.type,
      a.account_number,
      (COALESCE(a.current_balance, 0) + COALESCE((SELECT SUM(c.current_balance) FROM categories c WHERE c.account_id = a.id), 0))::numeric as current_balance,
      a.created_at,
      a.updated_at,
      COALESCE(
        (SELECT json_agg(
          json_build_object(
            'id', c.id,
            'name', c.name,
            'current_balance', c.current_balance::numeric
          )
        ) FROM categories c WHERE c.account_id = a.id),
        '[]'::json
      ) as categories
    FROM accounts a
    WHERE a.id = $1 AND a.workspace_id = COALESCE($3::uuid, (SELECT id FROM workspaces WHERE created_by = $2 AND is_personal))
  `;
  const { rows } = await pool.query(query, [id, userId, workspaceId]);
  return rows[0] || null;
};

const createAccount = async (accountData) => {
  const query = `
    INSERT INTO accounts (user_id, name, type, account_number, current_balance, workspace_id)
    VALUES ($1, $2, $3, $4, $5, $6)
    RETURNING *
  `;
  const values = [
    accountData.user_id,
    accountData.name,
    accountData.type || "bank",
    accountData.account_number || null,
    accountData.current_balance || 0,
    accountData.workspace_id || null, // null: diisi trigger
  ];
  const { rows } = await pool.query(query, values);
  return rows[0];
};

const updateAccount = async (id, userId, accountData, workspaceId = null) => {
  const query = `
    UPDATE accounts
    SET name = COALESCE($1, name),
        type = COALESCE($2, type),
        account_number = COALESCE($3, account_number),
        updated_at = NOW()
    WHERE id = $4 AND workspace_id = COALESCE($6::uuid, (SELECT id FROM workspaces WHERE created_by = $5 AND is_personal))
    RETURNING *
  `;
  const values = [
    accountData.name,
    accountData.type,
    accountData.account_number,
    id,
    userId,
    workspaceId,
  ];
  const { rows } = await pool.query(query, values);
  return rows[0] || null;
};

const updateAccountBalance = async (id, amountDelta, client = pool) => {
  const query = `
    UPDATE accounts
    SET current_balance = current_balance + $1,
        updated_at = NOW()
    WHERE id = $2
    RETURNING *
  `;
  const { rows } = await client.query(query, [amountDelta, id]);
  return rows[0] || null;
};

const deleteAccount = async (id, userId, workspaceId = null) => {
  const query = "DELETE FROM accounts WHERE id = $1 AND workspace_id = COALESCE($3::uuid, (SELECT id FROM workspaces WHERE created_by = $2 AND is_personal)) RETURNING *";
  const { rows } = await pool.query(query, [id, userId, workspaceId]);
  return rows[0] || null;
};

module.exports = {
  findAllAccounts,
  findAccountById,
  createAccount,
  updateAccount,
  updateAccountBalance,
  deleteAccount,
};
