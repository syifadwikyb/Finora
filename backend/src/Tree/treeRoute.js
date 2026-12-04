const express = require("express");
const router = express.Router();
const treeController = require("./treeController");
const workspaceMiddleware = require("../middleware/workspaceMiddleware");
router.use(workspaceMiddleware);

router.get("/", treeController.getTree);

module.exports = router;