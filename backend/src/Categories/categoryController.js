const categoryService = require("./categoryService");

const handleError = (res, error, fallback) => {
  console.error("[ERROR]", error.message);
  res.status(error.statusCode || 500).json({
    success: false,
    message: error.statusCode ? error.message : fallback,
  });
};

const getCategories = async (req, res) => {
  try {
    const userId = req.query.userId || null;
    const data = await categoryService.getAllCategories(userId, req.workspace?.id);
    res.status(200).json({ success: true, message: "Categories fetched successfully", data });
  } catch (error) {
    handleError(res, error, "Failed to fetch categories");
  }
};

const getCategory = async (req, res) => {
  try {
    const userId = req.query.userId || null;
    const data = await categoryService.getCategoryById(req.params.id, userId, req.workspace?.id);
    res.status(200).json({ success: true, message: "Category fetched successfully", data });
  } catch (error) {
    handleError(res, error, "Failed to fetch category");
  }
};

const createCategory = async (req, res) => {
  try {
    const data = await categoryService.createCategory(req.body, req.workspace?.id);
    res.status(201).json({ success: true, message: "Category created successfully", data });
  } catch (error) {
    handleError(res, error, "Failed to create category");
  }
};

const updateCategory = async (req, res) => {
  try {
    const userId = req.query.userId || null;
    const data = await categoryService.updateCategory(req.params.id, userId, req.body, req.workspace?.id);
    res.status(200).json({ success: true, message: "Category updated successfully", data });
  } catch (error) {
    handleError(res, error, "Failed to update category");
  }
};

// PATCH memakai handler yang sama; field yang tidak dikirim tidak diubah
const patchCategory = updateCategory;

const deleteCategory = async (req, res) => {
  try {
    const userId = req.query.userId || null;
    const data = await categoryService.deleteCategory(req.params.id, userId, req.workspace?.id);
    res.status(200).json({ success: true, message: "Category deleted successfully", data });
  } catch (error) {
    handleError(res, error, "Failed to delete category");
  }
};

module.exports = {
  getCategories,
  getCategory,
  createCategory,
  updateCategory,
  patchCategory,
  deleteCategory,
};