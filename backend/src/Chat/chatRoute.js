const express = require("express");
const router = express.Router();
const chatController = require("./chatController");
const workspaceMiddleware = require("../middleware/workspaceMiddleware");

router.post("/", workspaceMiddleware, chatController.chat);
router.post("/execute", workspaceMiddleware, chatController.execute);
router.get("/health", chatController.health);

module.exports = router;