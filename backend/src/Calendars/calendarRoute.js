const express = require("express");
const router = express.Router();
const calendarController = require("./calenderController");
const workspaceMiddleware = require("../middleware/workspaceMiddleware");

router.use(workspaceMiddleware);
router.get("/", calendarController.getMonthlyCalendar);

module.exports = router;