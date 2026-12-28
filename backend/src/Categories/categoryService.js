const categoryRepository = require("./categoryRepository");

const httpError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const assertValidId = (id) => {
  if (!id || isNaN(id)) throw httpError("Invalid category ID", 400);
};

const assertAccountAllowed = async (accountId, userId, workspaceId) => {
  if (!accountId) return;
  const ok = await categoryRepository.accountBelongsToWorkspace(accountId, userId, workspaceId);
  if (!ok) throw httpError("Account not found in this workspace", 404);
};

const getAllCategories = async (userId, workspaceId = null) => {
  return await categoryRepository.findAllCategories(userId, workspaceId);
};

const getCategoryById = async (id, userId, workspaceId = null) => {
  assertValidId(id);
  const category = await categoryRepository.findCategoryById(id, userId, undefined, workspaceId);
  if (!category) throw httpError("Category not found", 404);
  return category;
};

const createCategory = async (data, workspaceId = null) => {
  if (!data.name || typeof data.name !== "string" || data.name.trim() === "") {
    throw httpError("Category name is required", 400);
  }

  const accountId = data.account_id ? Number(data.account_id) : null;
  const parentId = data.parent_id ? Number(data.parent_id) : null;
  await assertAccountAllowed(accountId, data.user_id, workspaceId);

  return await categoryRepository.createCategory(
    {
      name: data.name.trim(),
      user_id: data.user_id || null,
      account_id: accountId,
      parent_id: parentId,
    },
    workspaceId
  );
};

const updateCategory = async (id, userId, data, workspaceId = null) => {
  assertValidId(id);

  const existing = await categoryRepository.findCategoryById(id, userId, undefined, workspaceId);
  if (!existing) throw httpError("Category not found", 404);

  // Kategori global tidak boleh diubah oleh user
  if (existing.user_id === null) throw httpError("Global category cannot be modified", 403);

  if (data.name !== undefined && (typeof data.name !== "string" || data.name.trim() === "")) {
    throw httpError("Category name cannot be empty", 400);
  }

  const categoryData = {
    name: data.name ? data.name.trim() : undefined,
    account_id: data.account_id !== undefined ? (data.account_id ? Number(data.account_id) : null) : undefined,
    parent_id: data.parent_id !== undefined ? (data.parent_id ? Number(data.parent_id) : null) : undefined,
  };
  if (categoryData.parent_id !== undefined && Number(categoryData.parent_id) === Number(id)) {
    throw httpError("Category cannot be its own parent", 400);
  }

  if (categoryData.account_id) await assertAccountAllowed(categoryData.account_id, userId, workspaceId);

  const updated = await categoryRepository.updateCategory(id, userId, categoryData, workspaceId);
  if (!updated) throw httpError("Category not found", 404);
  return updated;
};

const deleteCategory = async (id, userId, workspaceId = null) => {
  assertValidId(id);

  const existing = await categoryRepository.findCategoryById(id, userId, undefined, workspaceId);
  if (!existing) throw httpError("Category not found", 404);
  if (existing.user_id === null) throw httpError("Global category cannot be deleted", 403);

  const transactionCount = await categoryRepository.countTransactionsByCategoryId(id);
  if (transactionCount > 0) {
    throw httpError("Cannot delete category because it is used in transactions", 409);
  }

  return await categoryRepository.deleteCategory(id, userId, workspaceId);
};

module.exports = {
  getAllCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
};