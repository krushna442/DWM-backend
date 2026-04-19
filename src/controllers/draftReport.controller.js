const DraftReport = require("../models/draftReport.model");
const DailyReport = require("../models/dailyReport.model");
const R = require("../utils/response");

// GET /api/draft/:sessionId
async function getDraft(req, res) {
  try {
    const draft = await DraftReport.getDraft(req.params.sessionId);
    if (!draft) return R.ok(res, null);

    // Check if a report already exists for this date
    const alreadySaved = await DailyReport.checkDateExists(draft.report_date);

    return R.ok(res, { ...draft, alreadySaved });
  } catch (err) {
    return R.serverError(res, err);
  }
}

// POST /api/draft/:sessionId
async function saveDraft(req, res) {
  try {
    const { sessionId } = req.params;
    const { report_date, data } = req.body;
    if (!report_date) return R.error(res, "report_date is required");
    if (!data || typeof data !== "object") return R.error(res, "data is required and must be an object");

    await DraftReport.upsertDraft(sessionId, report_date, data);
    return R.ok(res, { saved: true, report_date, updated_at: new Date().toISOString() });
  } catch (err) {
    return R.serverError(res, err);
  }
}

// DELETE /api/draft/:sessionId
async function deleteDraft(req, res) {
  try {
    await DraftReport.deleteDraft(req.params.sessionId);
    return R.ok(res, { deleted: true });
  } catch (err) {
    return R.serverError(res, err);
  }
}

module.exports = { getDraft, saveDraft, deleteDraft };
