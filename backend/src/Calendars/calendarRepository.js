const pool = require("../config/db");

const ws = (w, u) =>
  `COALESCE($${w}::uuid, (SELECT id FROM workspaces WHERE created_by = $${u} AND is_personal))`;

// Total pemasukan & pengeluaran per tanggal dalam satu bulan
const getDailyTotals = async (userId, year, month, workspaceId = null) => {
  const { rows } = await pool.query(
    `SELECT to_char(transaction_date, 'YYYY-MM-DD') AS date,
            COALESCE(SUM(CASE WHEN type = 'income'  THEN amount ELSE 0 END), 0)::numeric AS income,
            COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0)::numeric AS expense,
            COUNT(*)::int AS count
     FROM transactions
     WHERE workspace_id = ${ws(4, 1)}
       AND transaction_date >= make_date($2, $3, 1)
       AND transaction_date <  make_date($2, $3, 1) + INTERVAL '1 month'
     GROUP BY transaction_date
     ORDER BY transaction_date`,
    [userId || "", year, month, workspaceId]
  );
  return rows;
};

// Total per kategori dalam satu bulan (dipisah income / expense)
const getCategoryTotals = async (userId, year, month, workspaceId = null) => {
  const { rows } = await pool.query(
    `SELECT t.type, c.name, SUM(t.amount)::numeric AS total
     FROM transactions t
     LEFT JOIN categories c ON c.id = t.category_id
     WHERE t.workspace_id = ${ws(4, 1)}
       AND t.transaction_date >= make_date($2, $3, 1)
       AND t.transaction_date <  make_date($2, $3, 1) + INTERVAL '1 month'
     GROUP BY t.type, c.id, c.name
     ORDER BY total DESC`,
    [userId || "", year, month, workspaceId]
  );
  return rows;
};

module.exports = { getDailyTotals, getCategoryTotals };