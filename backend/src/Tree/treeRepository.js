const pool = require("../config/db");

const ws = (w, u) =>
  `COALESCE($${w}::uuid, (SELECT id FROM workspaces WHERE created_by = $${u} AND is_personal))`;

// start/end boleh null (artinya seluruh riwayat)
const getTotals = async (userId, start, end, workspaceId = null) => {
  const { rows } = await pool.query(
    `SELECT
       COALESCE(SUM(amount) FILTER (WHERE type = 'income'), 0)::numeric  AS income,
       COALESCE(SUM(amount) FILTER (WHERE type = 'expense'), 0)::numeric AS expense,
       COUNT(*) FILTER (WHERE type = 'income')::int  AS income_count,
       COUNT(*) FILTER (WHERE type = 'expense')::int AS expense_count
     FROM transactions
     WHERE workspace_id = ${ws(4, 1)}
       AND ($2::date IS NULL OR transaction_date >= $2::date)
       AND ($3::date IS NULL OR transaction_date <  $3::date)`,
    [userId || "", start, end, workspaceId]
  );
  return rows[0];
};

module.exports = { getTotals };