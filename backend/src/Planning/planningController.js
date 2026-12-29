const planningService = require("./planningService");

const handleError = (res, err, fallback) => {
  console.error("[ERROR PLANNING]", err.message);
  res.status(err.statusCode || 500).json({ success: false, message: err.message || fallback });
};

const getUserId = (req) => req.auth?.uid || req.query.userId || req.body?.user_id;

const getPlans = async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) return res.status(400).json({ success: false, message: "User ID is required" });
    const now = new Date();
    const year = req.query.year || now.getFullYear();
    const month = req.query.month || now.getMonth() + 1;
    const data = await planningService.getMonthlyPlans(userId, year, month);
    res.json({ success: true, data });
  } catch (err) {
    handleError(res, err, "Failed to fetch plans");
  }
};

const createPlan = async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) return res.status(400).json({ success: false, message: "User ID is required" });
    const data = await planningService.createPlan(userId, req.body);
    res.status(201).json({ success: true, data });
  } catch (err) {
    handleError(res, err, "Failed to create plan");
  }
};

const updatePlan = async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) return res.status(400).json({ success: false, message: "User ID is required" });
    const data = await planningService.updatePlan(req.params.id, userId, req.body);
    res.json({ success: true, data });
  } catch (err) {
    handleError(res, err, "Failed to update plan");
  }
};

const deletePlan = async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) return res.status(400).json({ success: false, message: "User ID is required" });
    await planningService.deletePlan(req.params.id, userId);
    res.json({ success: true });
  } catch (err) {
    handleError(res, err, "Failed to delete plan");
  }
};

module.exports = { getPlans, createPlan, updatePlan, deletePlan };
