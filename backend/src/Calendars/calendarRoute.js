const express = require("express");
const router = express.Router();
const calendarController = require("./calenderController");

router.get("/", calendarController.getMonthlyCalendar);

module.exports = router;