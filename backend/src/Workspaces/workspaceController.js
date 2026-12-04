const workspaceService = require("./workspaceService");

const handleError = (res, error, fallback) => {
  console.error("[ERROR WORKSPACE]", error.message);
  res.status(error.statusCode || 500).json({
    success: false,
    message: error.message || fallback,
  });
};

const getUserId = (req) => req.query.userId || req.body?.user_id;

const listWorkspaces = async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) return res.status(400).json({ success: false, message: "User ID is required" });
    const data = await workspaceService.listWorkspaces(userId);
    res.status(200).json({ success: true, data });
  } catch (error) {
    handleError(res, error, "Failed to fetch shared wallets");
  }
};

const createWorkspace = async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) return res.status(400).json({ success: false, message: "User ID is required" });
    const data = await workspaceService.createWorkspace(userId, req.body.name);
    res.status(201).json({ success: true, data });
  } catch (error) {
    handleError(res, error, "Failed to create shared wallet");
  }
};

const joinWorkspace = async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) return res.status(400).json({ success: false, message: "User ID is required" });
    const data = await workspaceService.joinWorkspace(userId, req.body.code);
    res.status(200).json({ success: true, data });
  } catch (error) {
    handleError(res, error, "Failed to join shared wallet");
  }
};

const getWorkspaceDetail = async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) return res.status(400).json({ success: false, message: "User ID is required" });
    const data = await workspaceService.getWorkspaceDetail(req.params.id, userId);
    res.status(200).json({ success: true, data });
  } catch (error) {
    handleError(res, error, "Failed to fetch shared wallet detail");
  }
};

const contribute = async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) return res.status(400).json({ success: false, message: "User ID is required" });
    const data = await workspaceService.contribute(req.params.id, userId, req.body);
    res.status(201).json({ success: true, data });
  } catch (error) {
    handleError(res, error, "Failed to contribute to shared wallet");
  }
};

const withdraw = async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) return res.status(400).json({ success: false, message: "User ID is required" });
    const data = await workspaceService.withdraw(req.params.id, userId, req.body);
    res.status(201).json({ success: true, data });
  } catch (error) {
    handleError(res, error, "Failed to withdraw from shared wallet");
  }
};

const createTransaction = async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) return res.status(400).json({ success: false, message: "User ID is required" });
    const data = await workspaceService.createTransaction(req.params.id, userId, req.body);
    res.status(201).json({ success: true, data });
  } catch (error) {
    handleError(res, error, "Failed to create shared wallet transaction");
  }
};

const updateTransaction = async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) return res.status(400).json({ success: false, message: "User ID is required" });
    const data = await workspaceService.updateTransaction(req.params.id, req.params.txId, userId, req.body);
    res.status(200).json({ success: true, data });
  } catch (error) {
    handleError(res, error, "Failed to update shared wallet transaction");
  }
};

const deleteTransaction = async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) return res.status(400).json({ success: false, message: "User ID is required" });
    const data = await workspaceService.deleteTransaction(req.params.id, req.params.txId, userId);
    res.status(200).json({ success: true, data });
  } catch (error) {
    handleError(res, error, "Failed to delete shared wallet transaction");
  }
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
