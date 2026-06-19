const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/attendance.controller");

// ── Attendance Routes ──────────────────────────────────────────────────────────
// POST   /api/attendance              → Submit working-day attendance
// POST   /api/attendance/holiday      → Submit holiday record
// GET    /api/attendance/month/:ym    → Get all records for month (YYYY-MM)
// GET    /api/attendance/:date        → Get record for a specific date (YYYY-MM-DD)

router.post("/holiday", ctrl.submitHoliday);           // must be before /:date
router.get("/month/:ym", ctrl.getMonthAttendance);     // must be before /:date
router.post("/", ctrl.submitAttendance);
router.get("/:date", ctrl.getAttendance);

module.exports = router;
