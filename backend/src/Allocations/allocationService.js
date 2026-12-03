const allocationRepository = require("./allocationRepository");

const httpError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const assertValidId = (id) => {
  if (!id || isNaN(id)) throw httpError("Invalid allocation ID", 400);
};

const assertAccountAllowed = async (accountId, userId, workspaceId) => {
  const ok = await allocationRepository.accountBelongsToWorkspace(accountId, userId, workspaceId);
  if (!ok) throw httpError("Account not found", 404);
};

const getAllAllocations = async (userId, filters = {}, workspaceId = null) => {
  return await allocationRepository.findAllAllocations(userId, filters.accountId || null, workspaceId);
};

const getAllocationById = async (id, userId, workspaceId = null) => {
  assertValidId(id);
  const allocation = await allocationRepository.findAllocationById(id, userId, workspaceId);
  if (!allocation) throw httpError("Allocation not found", 404);
  return allocation;
};

const createAllocation = async (data, workspaceId = null) => {
  if (!data.user_id) throw httpError("User ID is required", 400);
  if (!data.name || typeof data.name !== "string" || data.name.trim() === "") {
    throw httpError("Allocation name is required", 400);
  }
  if (!data.account_id || isNaN(data.account_id)) {
    throw httpError("Valid account_id is required", 400);
  }

  // Akun harus ada di workspace yang sama
  await assertAccountAllowed(data.account_id, data.user_id, workspaceId);

  const targetAmount = Number(data.target_amount) || 0;
  if (targetAmount < 0) throw httpError("Target amount cannot be negative", 400);

  const initialBalance = Number(data.current_balance) || 0;
  if (initialBalance < 0) throw httpError("Current balance cannot be negative", 400);

  return await allocationRepository.createAllocation(
    {
      user_id: data.user_id,
      account_id: Number(data.account_id),
      name: data.name.trim(),
      target_amount: targetAmount,
      current_balance: initialBalance,
    },
    workspaceId
  );
};

const updateAllocation = async (id, userId, data, workspaceId = null) => {
  assertValidId(id);

  const existing = await allocationRepository.findAllocationById(id, userId, workspaceId);
  if (!existing) throw httpError("Allocation not found", 404);

  if (data.account_id) await assertAccountAllowed(data.account_id, userId, workspaceId);

  if (data.name !== undefined && (typeof data.name !== "string" || data.name.trim() === "")) {
    throw httpError("Allocation name cannot be empty", 400);
  }

  const updateData = {
    name: data.name ? data.name.trim() : undefined,
    account_id: data.account_id ? Number(data.account_id) : undefined,
    target_amount: data.target_amount !== undefined ? Number(data.target_amount) : undefined,
  };

  const updated = await allocationRepository.updateAllocation(id, userId, updateData, workspaceId);
  if (!updated) throw httpError("Allocation not found", 404);
  return updated;
};

const deleteAllocation = async (id, userId, workspaceId = null) => {
  assertValidId(id);

  const existing = await allocationRepository.findAllocationById(id, userId, workspaceId);
  if (!existing) throw httpError("Allocation not found", 404);

  return await allocationRepository.deleteAllocation(id, userId, workspaceId);
};

module.exports = {
  getAllAllocations,
  getAllocationById,
  createAllocation,
  updateAllocation,
  deleteAllocation,
};