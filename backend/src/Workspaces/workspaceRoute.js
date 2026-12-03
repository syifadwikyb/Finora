const express = require("express");
const router = express.Router();
const workspaceController = require("./workspaceController");

router.get("/", workspaceController.listWorkspaces);
router.post("/", workspaceController.createWorkspace);
router.post("/join", workspaceController.joinWorkspace);
router.get("/:id", workspaceController.getWorkspaceDetail);
router.post("/:id/contribute", workspaceController.contribute);
router.post("/:id/withdraw", workspaceController.withdraw);
router.post("/:id/transactions", workspaceController.createTransaction);
router.put("/:id/transactions/:txId", workspaceController.updateTransaction);
router.delete("/:id/transactions/:txId", workspaceController.deleteTransaction);

module.exports = router;
