const pool = require("../config/db");

// ─── Draft Report Model ───────────────────────────────────────────────────────
// Each browser session gets ONE active draft.
// session_id is a UUID generated in localStorage on the frontend.

/**
 * Get the current draft for a session.
 * Returns { session_id, report_date, data, updated_at } or null.
 */
async function getDraft(sessionId) {
  const [rows] = await pool.query(
    "SELECT * FROM daily_report_draft WHERE session_id = ? LIMIT 1",
    [sessionId]
  );
  if (!rows[0]) return null;
  const row = rows[0];
  return {
    session_id: row.session_id,
    report_date: row.report_date instanceof Date
      ? row.report_date.toISOString().split("T")[0]
      : row.report_date,
    data: typeof row.data === "string" ? JSON.parse(row.data) : row.data,
    updated_at: row.updated_at,
  };
}

/**
 * Create or update the draft for a session.
 */
async function upsertDraft(sessionId, reportDate, data) {
  const [result] = await pool.query(
    `INSERT INTO daily_report_draft (session_id, report_date, data)
     VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE
       report_date = VALUES(report_date),
       data = VALUES(data),
       updated_at = NOW()`,
    [sessionId, reportDate, JSON.stringify(data)]
  );
  return result;
}

/**
 * Delete (clear) the draft for a session after final save.
 */
async function deleteDraft(sessionId) {
  const [result] = await pool.query(
    "DELETE FROM daily_report_draft WHERE session_id = ?",
    [sessionId]
  );
  return result;
}

module.exports = { getDraft, upsertDraft, deleteDraft };
