const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/dailyReport.controller");

// ── Daily Report CRUD ────────────────────────────────────────────────────────
// POST   /api/reports              → create or upsert full daily report
// GET    /api/reports              → list all reports (paginated)
// GET    /api/reports/:date        → get single report by date (YYYY-MM-DD)
// PATCH  /api/reports/:date/fields/:fieldName → update one field
// DELETE /api/reports/:date        → delete a report

router.post("/", ctrl.upsertReport);
router.get("/", ctrl.list);
router.get("/check/:date", ctrl.checkDate);  // must be BEFORE /:date
router.get("/latest", ctrl.getLatest);        // must be BEFORE /:date
router.get("/last-inserted", ctrl.getLastInserted);

router.get("/:date", ctrl.getByDate);
router.patch("/:date/fields/:fieldName", ctrl.updateField);
router.delete("/:date", ctrl.remove);
router.get("/month/:monthKey", ctrl.getByMonth);

module.exports = router;
