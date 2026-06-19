const Attendance = require("../models/attendance.model");
const R = require("../utils/response");

// ─── POST /api/attendance ─────────────────────────────────────────────────────
// Submit working day attendance
async function submitAttendance(req, res) {
  try {
    const { date, records } = req.body;
    if (!date) return R.error(res, "date is required");
    if (!Array.isArray(records) || records.length === 0)
      return R.error(res, "records must be a non-empty array");

    // Validate each record has emp_code, name, status
    for (const r of records) {
      if (!r.emp_code || !r.name || !["P", "A"].includes(r.status)) {
        return R.error(
          res,
          "Each record must have emp_code, name, and status (P or A)"
        );
      }
    }

    await Attendance.upsert(date, "working", null, records);
    const saved = await Attendance.getByDate(date);
    return R.ok(res, saved);
  } catch (err) {
    return R.serverError(res, err);
  }
}

// ─── POST /api/attendance/holiday ─────────────────────────────────────────────
// Submit a holiday record
async function submitHoliday(req, res) {
  try {
    const { date, holiday_name } = req.body;
    if (!date) return R.error(res, "date is required");
    if (!holiday_name || !holiday_name.trim())
      return R.error(res, "holiday_name is required");

    await Attendance.upsert(date, "holiday", holiday_name.trim(), null);
    const saved = await Attendance.getByDate(date);
    return R.ok(res, saved);
  } catch (err) {
    return R.serverError(res, err);
  }
}

// ─── GET /api/attendance/month/:ym ────────────────────────────────────────────
// Get all records for a month (YYYY-MM) — must be registered BEFORE /:date
async function getMonthAttendance(req, res) {
  try {
    const { ym } = req.params;
    if (!/^\d{4}-\d{2}$/.test(ym))
      return R.error(res, "Invalid month format. Use YYYY-MM");
    const rows = await Attendance.getByMonth(ym);
    return R.ok(res, rows);
  } catch (err) {
    return R.serverError(res, err);
  }
}

// ─── GET /api/attendance/:date ────────────────────────────────────────────────
// Get a single record by date
async function getAttendance(req, res) {
  try {
    const { date } = req.params;
    const row = await Attendance.getByDate(date);
    if (!row) return R.notFound(res, `No attendance record for ${date}`);
    return R.ok(res, row);
  } catch (err) {
    return R.serverError(res, err);
  }
}

module.exports = {
  submitAttendance,
  submitHoliday,
  getMonthAttendance,
  getAttendance,
};
