const express = require("express");
const router = express.Router();
const planningController = require("./planningController");

router.get("/", planningController.getPlans);
router.post("/", planningController.createPlan);
router.put("/:id", planningController.updatePlan);
router.delete("/:id", planningController.deletePlan);

module.exports = router;
