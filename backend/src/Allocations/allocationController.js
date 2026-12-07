const allocationService = require("./allocationService");

const handleError = (res, error, fallback) => {
  console.error("[ERROR]", error.message);
  res.status(error.statusCode || 500).json({
    success: false,
    message: error.statusCode ? error.message : fallback,
  });
};

const getAllocations = async (req, res) => {
  try {
    const userId = req.query.userId;
    if (!userId) {
      return res.status(400).json({ success: false, message: "User ID is required" });
    }
    const data = await allocationService.getAllAllocations(userId, req.query, req.workspace?.id);
    res.status(200).json({ success: true, message: "Allocations fetched successfully", data });
  } catch (error) {
    handleError(res, error, "Failed to fetch allocations");
  }
};

const getAllocation = async (req, res) => {
  try {
    const userId = req.query.userId;
    if (!userId) {
      return res.status(400).json({ success: false, message: "User ID is required" });
    }
    const data = await allocationService.getAllocationById(req.params.id, userId, req.workspace?.id);
    res.status(200).json({ success: true, message: "Allocation fetched successfully", data });
  } catch (error) {
    handleError(res, error, "Failed to fetch allocation");
  }
};

const createAllocation = async (req, res) => {
  try {
    const data = await allocationService.createAllocation(req.body, req.workspace?.id);
    res.status(201).json({ success: true, message: "Allocation created successfully", data });
  } catch (error) {
    handleError(res, error, "Failed to create allocation");
  }
};

const updateAllocation = async (req, res) => {
  try {
    const userId = req.body.user_id || req.query.userId;
    if (!userId) {
      return res.status(400).json({ success: false, message: "User ID is required" });
    }
    const data = await allocationService.updateAllocation(req.params.id, userId, req.body, req.workspace?.id);
    res.status(200).json({ success: true, message: "Allocation updated successfully", data });
  } catch (error) {
    handleError(res, error, "Failed to update allocation");
  }
};

const deleteAllocation = async (req, res) => {
  try {
    const userId = req.query.userId || req.body?.user_id;
    if (!userId) {
      return res.status(400).json({ success: false, message: "User ID is required" });
    }
    const data = await allocationService.deleteAllocation(req.params.id, userId, req.workspace?.id);
    res.status(200).json({ success: true, message: "Allocation deleted successfully", data });
  } catch (error) {
    handleError(res, error, "Failed to delete allocation");
  }
};

module.exports = {
  getAllocations,
  getAllocation,
  createAllocation,
  updateAllocation,
  deleteAllocation,
};