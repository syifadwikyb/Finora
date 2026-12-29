const pool = require("../config/db");

let schemaReady = false;
const ensureSchema = async () => {
  if (schemaReady) return;
  await pool.query(`
    CREATE TABLE IF NOT EXISTS financial_plans (
      id serial PRIMARY KEY,
      user_id text NOT NULL,
      title text NOT NULL,
      type text NOT NULL CHECK (type IN ('income', 'expense')),
      amount numeric NOT NULL CHECK (amount > 0),
      category_id integer REFERENCES categories(id) ON DELETE SET NULL,
      account_id integer REFERENCES accounts(id) ON DELETE SET NULL,
      plan_date date NOT NULL,
      note text,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS idx_financial_plans_user_date ON financial_plans (user_id, plan_date);
  `);
  schemaReady = true;
};

const getPlansByMonth = async (userId, year, month) => {
  await ensureSchema();
  const startDate = `${year}-${String(month).padStart(2, "0")}-01`;
  const { rows } = await pool.query(
    `SELECT
       p.id,
       p.user_id,
       p.title,
       p.type,
       p.amount::numeric,
       p.category_id,
       p.account_id,
       p.plan_date::text,
       p.note,
       c.name AS category_name,
       a.name AS account_name
     FROM financial_plans p
     LEFT JOIN categories c ON c.id = p.category_id
     LEFT JOIN accounts a ON a.id = p.account_id
     WHERE p.user_id = $1
       AND p.plan_date >= $2::date
       AND p.plan_date < ($2::date + INTERVAL '1 month')
     ORDER BY p.plan_date ASC, p.id ASC`,
    [userId, startDate]
  );
  return rows;
};

const createPlan = async (data) => {
  await ensureSchema();
  const { rows } = await pool.query(
    `INSERT INTO financial_plans (user_id, title, type, amount, category_id, account_id, plan_date, note)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING *, plan_date::text`,
    [
      data.user_id,
      data.title,
      data.type,
      data.amount,
      data.category_id || null,
      data.account_id || null,
      data.plan_date,
      data.note || null,
    ]
  );
  return rows[0];
};

const updatePlan = async (id, userId, data) => {
  await ensureSchema();
  const { rows } = await pool.query(
    `UPDATE financial_plans
     SET title = COALESCE($1, title),
         type = COALESCE($2, type),
         amount = COALESCE($3, amount),
         category_id = CASE WHEN $4::boolean THEN $5 ELSE category_id END,
         account_id = CASE WHEN $6::boolean THEN $7 ELSE account_id END,
         plan_date = COALESCE($8, plan_date),
         note = CASE WHEN $9::boolean THEN $10 ELSE note END,
         updated_at = NOW()
     WHERE id = $11 AND user_id = $12
     RETURNING *, plan_date::text`,
    [
      data.title ?? null,
      data.type ?? null,
      data.amount ?? null,
      data.category_id !== undefined,
      data.category_id ?? null,
      data.account_id !== undefined,
      data.account_id ?? null,
      data.plan_date ?? null,
      data.note !== undefined,
      data.note ?? null,
      id,
      userId,
    ]
  );
  return rows[0] || null;
};

const deletePlan = async (id, userId) => {
  await ensureSchema();
  const { rows } = await pool.query(
    `DELETE FROM financial_plans WHERE id = $1 AND user_id = $2 RETURNING id`,
    [id, userId]
  );
  return rows[0] || null;
};

module.exports = {
  getPlansByMonth,
  createPlan,
  updatePlan,
  deletePlan,
};
