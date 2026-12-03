const express = require("express");
const router = express.Router();
const accountController = require("./accountController");
const workspaceMiddleware = require("../middleware/workspaceMiddleware");

router.use(workspaceMiddleware);

router.get("/", accountController.getAccounts);
router.get("/:id", accountController.getAccount);
router.post("/", accountController.createAccount);
router.put("/:id", accountController.updateAccount);
router.delete("/:id", accountController.deleteAccount);

module.exports = router;

