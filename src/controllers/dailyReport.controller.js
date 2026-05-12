const DailyReport = require("../models/dailyReport.model");
const { computeAll, computeField } = require("../utils/analyticsEngine");
const R = require("../utils/response");

// POST /api/reports
// Create or update (upsert) a full daily report.
// Accepts the frontend DailyEntry shape directly.
async function upsertReport(req, res) {
  try {
    const { report_date, sessionId, ...rest } = req.body;
    if (!report_date) return R.error(res, "report_date is required");

    await DailyReport.upsert(report_date, rest);

    // If a sessionId is provided, clear the draft (final save)
    if (sessionId) {
      try {
        const DraftReport = require("../models/draftReport.model");
        await DraftReport.deleteDraft(sessionId);
      } catch (_) { /* non-fatal */ }
    }

    const saved = await DailyReport.getByDate(report_date);
    return R.ok(res, saved);

  } catch (err) {
    return R.serverError(res, err);
  }
}

// GET /api/reports/check/:date
// Returns { exists: true/false } — used by frontend before opening the form
async function checkDate(req, res) {
  try {
    const exists = await DailyReport.checkDateExists(req.params.date);
    return R.ok(res, { exists });
  } catch (err) {
    return R.serverError(res, err);
  }
}

// PATCH /api/reports/:date/fields/:fieldName
// Update a single field of an existing report
async function updateField(req, res) {
  try {
    const { date, fieldName } = req.params;
    const fieldData = req.body;
    if (!fieldData || typeof fieldData !== "object") return R.error(res, "Field data required");

    const existing = await DailyReport.getByDate(date);
    if (!existing) return R.notFound(res, `No report found for date: ${date}`);

    await DailyReport.updateField(date, fieldName, fieldData);
    const updated = await DailyReport.getByDate(date);
    return R.ok(res, updated);
  } catch (err) {
    if (err.message.startsWith("Unknown field")) return R.error(res, err.message);
    return R.serverError(res, err);
  }
}

// GET /api/reports/:date
async function getByDate(req, res) {
  try {
    const row = await DailyReport.getByDate(req.params.date);
    if (!row) return R.notFound(res, `No report for date: ${req.params.date}`);
    return R.ok(res, row);
  } catch (err) {
    return R.serverError(res, err);
  }
}

// GET /api/reports?page=1&limit=30
async function list(req, res) {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, parseInt(req.query.limit) || 30);
    const result = await DailyReport.list({ page, limit });
    return R.ok(res, result);
  } catch (err) {
    return R.serverError(res, err);
  }
}

// GET /api/reports/month/:monthKey
// Returns all reports for a given month (YYYY-MM)
async function getByMonth(req, res) {
  try {
    const { monthKey } = req.params;
    if (!/^\d{4}-\d{2}$/.test(monthKey)) return R.error(res, "monthKey must be YYYY-MM");

    const rows = await DailyReport.getByMonth(monthKey);
    return R.ok(res, rows);
  } catch (err) {
    return R.serverError(res, err);
  }
}

// DELETE /api/reports/:date
async function remove(req, res) {
  try {
    const result = await DailyReport.remove(req.params.date);
    if (result.affectedRows === 0) return R.notFound(res, `No report for date: ${req.params.date}`);
    return R.ok(res, { deleted: true });
  } catch (err) {
    return R.serverError(res, err);
  }
}

// GET /api/reports/latest
// Returns the most recent daily_report record (for pre-filling cumulative fields)
async function getLatest(req, res) {
  try {
    // getLastRecordBeforeDate returns a parseRow result — we re-fetch via getByDate for clean fromDb shape
    const [rows] = await require("../config/db").query(
      "SELECT * FROM daily_report ORDER BY report_date DESC LIMIT 1"
    );
    if (!rows || !rows.length) return R.ok(res, null);
    const entry = DailyReport.fromDb(rows[0]);
    return R.ok(res, entry);
  } catch (err) {
    return R.serverError(res, err);
  }
}

// GET /api/reports/last-inserted
// Returns the record inserted last (not according to date)
async function getLastInserted(req, res) {
  try {
    const [rows] = await require("../config/db").query(
        "SELECT * FROM daily_report ORDER BY submitted_at  DESC LIMIT 1"
    );
    if (!rows || !rows.length) return R.ok(res, null);
    const entry = DailyReport.fromDb(rows[0]);
    return R.ok(res, entry);
  } catch (err) {
    return R.serverError(res, err);
  }
}

// ─── Analytics ───────────────────────────────────────────────────────────────

// GET /api/analytics/:monthKey
// Returns full analytics for all 33 fields for a given month (YYYY-MM)
async function getMonthlyAnalytics(req, res) {
  try {
    const { monthKey } = req.params;
    if (!/^\d{4}-\d{2}$/.test(monthKey)) return R.error(res, "monthKey must be YYYY-MM");

    const rows = await DailyReport.getByMonth(monthKey);
    if (!rows.length) return R.ok(res, { month: monthKey, report_count: 0, analytics: [] });

    const analytics = computeAll(rows);
    return R.ok(res, { month: monthKey, report_count: rows.length, analytics });
  } catch (err) {
    return R.serverError(res, err);
  }
}

// GET /api/analytics/:monthKey/:fieldName
// Returns analytics for a single field in a given month
async function getFieldAnalytics(req, res) {
  try {
    const { monthKey, fieldName } = req.params;
    if (!/^\d{4}-\d{2}$/.test(monthKey)) return R.error(res, "monthKey must be YYYY-MM");

    const rows = await DailyReport.getByMonth(monthKey);
    if (!rows.length) return R.ok(res, { month: monthKey, report_count: 0, analytics: null });

    const analytics = computeField(fieldName, rows);
    return R.ok(res, { month: monthKey, report_count: rows.length, analytics });
  } catch (err) {
    if (err.message.startsWith("No analytics function")) return R.error(res, err.message);
    return R.serverError(res, err);
  }
}

// GET /api/analytics/range?from=YYYY-MM-DD&to=YYYY-MM-DD
// Returns full analytics across a custom date range
async function getRangeAnalytics(req, res) {
  try {
    const { from, to } = req.query;
    if (!from || !to) return R.error(res, "from and to query params required (YYYY-MM-DD)");

    const rows = await DailyReport.getByRange(from, to);
    if (!rows.length) return R.ok(res, { from, to, report_count: 0, analytics: [] });

    const analytics = computeAll(rows);
    return R.ok(res, { from, to, report_count: rows.length, analytics });
  } catch (err) {
    return R.serverError(res, err);
  }
}

module.exports = {
  upsertReport, checkDate, updateField, getByDate, getLatest, getLastInserted, list, remove,
  getMonthlyAnalytics, getFieldAnalytics, getRangeAnalytics, getByMonth
};
