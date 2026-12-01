const express = require("express");
const router = express.Router();
const treeController = require("./treeController");

router.get("/", treeController.getTree);

module.exports = router;