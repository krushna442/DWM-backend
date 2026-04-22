const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/deptOwner.controller");

// ── Department Owners ────────────────────────────────────────────────────────
// GET    /api/dept-owners        → get all owners sorted by sl
// PUT    /api/dept-owners        → replace entire list
// PATCH  /api/dept-owners/:sl    → update single owner by sl

router.get("/", ctrl.getAll);
router.put("/", ctrl.updateAll);
router.patch("/:sl", ctrl.updateOne);

module.exports = router;
