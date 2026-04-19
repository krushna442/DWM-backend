const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/dailyReport.controller");

// ── Analytics ────────────────────────────────────────────────────────────────
// GET /api/analytics/range?from=YYYY-MM-DD&to=YYYY-MM-DD  → range analytics
// GET /api/analytics/:monthKey                            → full month analytics (all 33 fields)
// GET /api/analytics/:monthKey/:fieldName                 → single field analytics for month

// NOTE: /range must be registered BEFORE /:monthKey to avoid param capture
router.get("/range", ctrl.getRangeAnalytics);
router.get("/:monthKey", ctrl.getMonthlyAnalytics);
router.get("/:monthKey/:fieldName", ctrl.getFieldAnalytics);

module.exports = router;
