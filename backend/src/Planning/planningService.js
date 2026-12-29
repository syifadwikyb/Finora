const planningRepository = require("./planningRepository");

const httpError = (statusCode, message) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

const getMonthlyPlans = async (userId, year, month) => {
  const y = Number(year);
  const m = Number(month);
  if (!y || !m || m < 1 || m > 12) {
    throw httpError(400, "Invalid year or month");
  }
  const plans = await planningRepository.getPlansByMonth(userId, y, m);
  let plannedIncome = 0;
  let plannedExpense = 0;
  for (const p of plans) {
    const amt = Number(p.amount || 0);
    if (p.type === "income") plannedIncome += amt;
    else plannedExpense += amt;
  }
  return {
    year: y,
    month: m,
    plannedIncome,
    plannedExpense,
    remaining: plannedIncome - plannedExpense,
    plans,
  };
};

const createPlan = async (userId, payload) => {
  const title = String(payload.title || "").trim();
  const amount = Number(payload.amount);
  const type = payload.type;
  const planDate = payload.plan_date;

  if (!title) throw httpError(400, "Judul planning wajib diisi");
  if (!["income", "expense"].includes(type)) throw httpError(400, "Tipe harus income atau expense");
  if (!amount || isNaN(amount) || amount <= 0) throw httpError(400, "Nominal harus lebih besar dari 0");
  if (!planDate) throw httpError(400, "Tanggal planning wajib diisi");

  return planningRepository.createPlan({
    user_id: userId,
    title,
    type,
    amount,
    category_id: payload.category_id ? Number(payload.category_id) : null,
    account_id: payload.account_id ? Number(payload.account_id) : null,
    plan_date: planDate,
    note: payload.note ? String(payload.note).trim() : null,
  });
};

const updatePlan = async (id, userId, payload) => {
  const planId = Number(id);
  if (!planId) throw httpError(400, "Invalid plan ID");

  if (payload.amount !== undefined && (isNaN(Number(payload.amount)) || Number(payload.amount) <= 0)) {
    throw httpError(400, "Nominal harus lebih besar dari 0");
  }
  if (payload.type !== undefined && !["income", "expense"].includes(payload.type)) {
    throw httpError(400, "Tipe harus income atau expense");
  }

  const updated = await planningRepository.updatePlan(planId, userId, {
    title: payload.title !== undefined ? String(payload.title).trim() : undefined,
    type: payload.type,
    amount: payload.amount !== undefined ? Number(payload.amount) : undefined,
    category_id: payload.category_id !== undefined ? (payload.category_id ? Number(payload.category_id) : null) : undefined,
    account_id: payload.account_id !== undefined ? (payload.account_id ? Number(payload.account_id) : null) : undefined,
    plan_date: payload.plan_date,
    note: payload.note !== undefined ? (payload.note ? String(payload.note).trim() : null) : undefined,
  });
  if (!updated) throw httpError(404, "Planning tidak ditemukan");
  return updated;
};

const deletePlan = async (id, userId) => {
  const planId = Number(id);
  if (!planId) throw httpError(400, "Invalid plan ID");
  const deleted = await planningRepository.deletePlan(planId, userId);
  if (!deleted) throw httpError(404, "Planning tidak ditemukan");
  return deleted;
};

module.exports = {
  getMonthlyPlans,
  createPlan,
  updatePlan,
  deletePlan,
};
