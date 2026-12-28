const pool = require("../config/db");

let parentColReady = false;
const ensureParentColumn = async () => {
  if (parentColReady) return;
  try {
    await pool.query(`
      ALTER TABLE categories ADD COLUMN IF NOT EXISTS parent_id integer REFERENCES categories(id) ON DELETE SET NULL;
      CREATE INDEX IF NOT EXISTS idx_categories_parent_id ON categories (parent_id);
    `);
    parentColReady = true;
  } catch (e) {
    // Abaikan jika user DB tidak punya izin ALTER (migrasi sudah dijalankan manual)
    parentColReady = true;
  }
};

// w = nomor parameter workspaceId (boleh null), u = nomor parameter userId
// Jika workspaceId null -> pakai workspace pribadi milik user.
const ws = (w, u) =>
  `COALESCE($${w}::uuid, (SELECT id FROM workspaces WHERE created_by = $${u} AND is_personal))`;

const BASE_SELECT = `
  SELECT 
    c.id,
    c.name,
    c.account_id,
    c.parent_id,
    pc.name AS parent_name,
    c.current_balance::numeric,
    c.user_id,
    c.workspace_id,
    CASE 
      WHEN a.id IS NOT NULL THEN json_build_object(
        'id', a.id,
        'name', a.name,
        'type', a.type,
        'account_number', a.account_number,
        'current_balance', (COALESCE(a.current_balance, 0) + COALESCE((SELECT SUM(c2.current_balance) FROM categories c2 WHERE c2.account_id = a.id), 0))::numeric
      )
      ELSE NULL
    END as account
  FROM categories c
  LEFT JOIN accounts a ON c.account_id = a.id
  LEFT JOIN categories pc ON c.parent_id = pc.id
`;

const findAllCategories = async (userId, workspaceId = null) => {
  await ensureParentColumn();
  const query = `
    ${BASE_SELECT}
    WHERE c.workspace_id = ${ws(2, 1)} OR c.user_id IS NULL
    ORDER BY COALESCE(c.parent_id, c.id) ASC, c.parent_id IS NOT NULL ASC, c.id ASC
  `;
  const { rows } = await pool.query(query, [userId || "", workspaceId]);
  return rows;
};

const findCategoryById = async (id, userId, client = pool, workspaceId = null) => {
  await ensureParentColumn();
  const query = `
    ${BASE_SELECT}
    WHERE c.id = $1 AND (c.workspace_id = ${ws(3, 2)} OR c.user_id IS NULL)
  `;
  const { rows } = await client.query(query, [id, userId || "", workspaceId]);
  return rows[0] || null;
};

const createCategory = async (categoryData, workspaceId = null) => {
  await ensureParentColumn();
  const query = `
    INSERT INTO categories (name, user_id, account_id, parent_id, current_balance, workspace_id)
    VALUES ($1, $2, $3, $4, $5, ${ws(6, 7)})
    RETURNING *
  `;
  const { rows } = await pool.query(query, [
    categoryData.name,
    categoryData.user_id || null,
    categoryData.account_id || null,
    categoryData.parent_id || null,
    categoryData.current_balance || 0,
    workspaceId,
    categoryData.user_id || null,
  ]);
  return rows[0];
};

const updateCategory = async (id, userId, categoryData, workspaceId = null) => {
  await ensureParentColumn();
  const hasAccount = categoryData.account_id !== undefined;
  const hasParent = categoryData.parent_id !== undefined;
  const query = `
    UPDATE categories
    SET name = COALESCE($1, name),
        account_id = CASE WHEN $2::boolean THEN $3 ELSE account_id END,
        parent_id = CASE WHEN $4::boolean THEN $5 ELSE parent_id END
    WHERE id = $6 AND workspace_id = ${ws(8, 7)}
    RETURNING *
  `;
  const { rows } = await pool.query(query, [
    categoryData.name ?? null,
    hasAccount,
    hasAccount ? categoryData.account_id : null,
    hasParent,
    hasParent ? categoryData.parent_id : null,
    id,
    userId || "",
    workspaceId,
  ]);
  return rows[0] || null;
};

const updateCategoryBalance = async (id, amountDelta, client = pool) => {
  const query = `
    UPDATE categories
    SET current_balance = current_balance + $1
    WHERE id = $2
    RETURNING *
  `;
  const { rows } = await client.query(query, [amountDelta, id]);
  return rows[0] || null;
};

const decreaseCategoryBalance = async (id, amount, client = pool) => {
  const query = `
    UPDATE categories
    SET current_balance = current_balance - $1::numeric
    WHERE id = $2 AND current_balance >= $1::numeric
    RETURNING *
  `;
  const { rows } = await client.query(query, [amount, id]);
  return rows[0] || null;
};

// Kategori global (user_id NULL) TIDAK bisa dihapus lewat endpoint ini
const deleteCategory = async (id, userId, workspaceId = null) => {
  const query = `
    DELETE FROM categories
    WHERE id = $1 AND workspace_id = ${ws(3, 2)}
    RETURNING *
  `;
  const { rows } = await pool.query(query, [id, userId || "", workspaceId]);
  return rows[0] || null;
};

const countTransactionsByCategoryId = async (categoryId) => {
  const query = "SELECT COUNT(*)::int as count FROM transactions WHERE category_id = $1";
  const { rows } = await pool.query(query, [categoryId]);
  return rows[0]?.count || 0;
};

// Pastikan akun yang ditautkan berada di workspace yang sama
const accountBelongsToWorkspace = async (accountId, userId, workspaceId = null) => {
  const query = `SELECT 1 FROM accounts WHERE id = $1 AND workspace_id = ${ws(3, 2)}`;
  const { rows } = await pool.query(query, [accountId, userId || "", workspaceId]);
  return rows.length > 0;
};

module.exports = {
  findAllCategories,
  findCategoryById,
  createCategory,
  updateCategory,
  updateCategoryBalance,
  decreaseCategoryBalance,
  deleteCategory,
  countTransactionsByCategoryId,
  accountBelongsToWorkspace,
};