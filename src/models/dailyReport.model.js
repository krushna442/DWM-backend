const pool = require("../config/db");

// ─── Field mapping: frontend DailyEntry key → DB column name ─────────────────
const FIELD_MAP = {
  safety:                        "f01_accident",
  customerRejectionCount:        "f02_customer_rejection",
  customerRejections:            "f02_customer_rejection",  // merged into same column
  production:                    "f03_production",
  cycleTime:                     "f04_cycle_time",
  perManPerDay:                  "f05_per_man_per_day",
  overtime:                      "f06_ot_hours_last_day",
  cumulativeOT:                  "f07_ot_hours_cumulative",
  dispatch:                      "f08_dispatch",
  productionPlanAdherence:       "f09_prod_plan_adherence",
  scheduleAdherence:             "f10_otif_adherence",
  materialShortageLoss:          "f11_prod_hours_loss",
  lineQualityIssues:             "f12_line_quality_issue",
  incomingMaterialQualityImpact: "f13_poor_incoming_material",
  absenteeism:                   "f14_absenteeism",
  machineBreakdown:              "f15_machine_breakdown",
  utilities:                     "f16_unit_consumption_last_day",
  sales:                         "f21_sales",
  training:                      "f22_training_last_day",
  qualityRatios:                 "f24_first_pass_ok",
  supplierRejectionCount:        "f26_supplier_rejection",
  supplierRejections:            "f26_supplier_rejection",  // merged
  pdiIssues:                     "f27_pdi_issue",
  fieldComplaints:               "f28_field_complaints",
  sopNonAdherence:               "f29_sop_non_adherence",
  fixtureIssues:                 "f30_fixture_issue",
  palletTrolleyIssues:           "f31_pallet_trolley_issue",
  materialShortageIssue:         "f32_material_shortage",
  otherCriticalIssue:            "f33_other_critical_issue",
  otherField1:                   "f33_other_critical_issue",  // packed into same JSON
  otherField2:                   "f33_other_critical_issue",
};

// Unique DB columns used (derived from FIELD_MAP values, deduped)
const DB_COLUMNS = [
  "f01_accident", "f02_customer_rejection", "f03_production",
  "f04_cycle_time", "f05_per_man_per_day", "f06_ot_hours_last_day",
  "f07_ot_hours_cumulative", "f08_dispatch", "f09_prod_plan_adherence",
  "f10_otif_adherence", "f11_prod_hours_loss", "f12_line_quality_issue",
  "f13_poor_incoming_material", "f14_absenteeism", "f15_machine_breakdown",
  "f16_unit_consumption_last_day", "f21_sales", "f22_training_last_day",
  "f24_first_pass_ok", "f26_supplier_rejection", "f27_pdi_issue",
  "f28_field_complaints", "f29_sop_non_adherence", "f30_fixture_issue",
  "f31_pallet_trolley_issue", "f32_material_shortage", "f33_other_critical_issue",
];

/**
 * Convert a frontend DailyEntry object → DB columns object.
 * We pack related fields into single JSON columns.
 */
function toDb(fe) {
  return {
    f01_accident:                { entries: fe.safety || [] },
    f02_customer_rejection:      { count: fe.customerRejectionCount || 0, items: fe.customerRejections || [] },
    f03_production:              fe.production || [],
    f04_cycle_time:              fe.cycleTime || {},
    f05_per_man_per_day:         fe.perManPerDay || {},
    f06_ot_hours_last_day:       fe.overtime || [],
    f07_ot_hours_cumulative:     fe.cumulativeOT || {},
    f08_dispatch:                fe.dispatch || [],
    f09_prod_plan_adherence:     fe.productionPlanAdherence || {},
    f10_otif_adherence:          fe.scheduleAdherence || {},
    f11_prod_hours_loss:         fe.materialShortageLoss || {},
    f12_line_quality_issue:      fe.lineQualityIssues || {},
    f13_poor_incoming_material:  fe.incomingMaterialQualityImpact || {},
    f14_absenteeism:             fe.absenteeism || {},
    f15_machine_breakdown:       fe.machineBreakdown || {},
    f16_unit_consumption_last_day: fe.utilities || {},
    f21_sales:                   fe.sales || {},
    f22_training_last_day:       fe.training || {},
    f24_first_pass_ok:           fe.qualityRatios || {},
    f26_supplier_rejection:      { count: fe.supplierRejectionCount || 0, items: fe.supplierRejections || [] },
    f27_pdi_issue:               fe.pdiIssues || {},
    f28_field_complaints:        fe.fieldComplaints || {},
    f29_sop_non_adherence:       fe.sopNonAdherence || {},
    f30_fixture_issue:           fe.fixtureIssues || {},
    f31_pallet_trolley_issue:    fe.palletTrolleyIssues || {},
    f32_material_shortage:       fe.materialShortageIssue || {},
    f33_other_critical_issue:    { issue: fe.otherCriticalIssue || {}, field1: fe.otherField1 || '', field2: fe.otherField2 || '' },
  };
}

/**
 * Convert a DB row → frontend DailyEntry object.
 */
function fromDb(row) {
  if (!row) return null;
  const p = (col) => {
    const v = row[col];
    if (v === null || v === undefined) return null;
    if (typeof v === "string") { try { return JSON.parse(v); } catch (_) { return v; } }
    return v;
  };

  const f01 = p("f01_accident") || {};
  const f02 = p("f02_customer_rejection") || {};
  const f26 = p("f26_supplier_rejection") || {};
  const f33 = p("f33_other_critical_issue") || {};

  return {
    id:                            String(row.id || ''),
    date:                          row.report_date instanceof Date
                                     ? row.report_date.toISOString().split("T")[0]
                                     : (row.report_date || ''),
    departmentId:                  '',
    createdBy:                     row.submitted_by || 'Admin',
    createdAt:                     row.submitted_at ? new Date(row.submitted_at).toISOString() : new Date().toISOString(),
    updatedAt:                     row.updated_at ? new Date(row.updated_at).toISOString() : new Date().toISOString(),

    safety:                        f01.entries || [],
    customerRejectionCount:        f02.count || 0,
    customerRejections:            f02.items || [],
    production:                    p("f03_production") || [],
    cycleTime:                     p("f04_cycle_time") || { front: 0, rear: 0, causeActions: [] },
    perManPerDay:                  p("f05_per_man_per_day") || { target: 6, actual: 0, causeActions: [] },
    overtime:                      p("f06_ot_hours_last_day") || [],
    cumulativeOT:                  p("f07_ot_hours_cumulative") || { previousTotal: 0, yesterdayOT: 0, todayCumulative: 0 },
    dispatch:                      p("f08_dispatch") || [],
    productionPlanAdherence:       p("f09_prod_plan_adherence") || { target: 95, actual: 0, causeActions: [] },
    scheduleAdherence:             p("f10_otif_adherence") || { target: 100, actual: 0, causeActions: [] },
    materialShortageLoss:          p("f11_prod_hours_loss") || { target: 0, actual: 0, causeActions: [] },
    lineQualityIssues:             p("f12_line_quality_issue") || { target: 0, actual: 0, causeActions: [] },
    incomingMaterialQualityImpact: p("f13_poor_incoming_material") || { target: 0, actual: 0, causeActions: [] },
    absenteeism:                   p("f14_absenteeism") || { target: 0, actual: 0, causeActions: [] },
    machineBreakdown:              p("f15_machine_breakdown") || { target: 30, actual: 0, causeActions: [] },
    utilities:                     p("f16_unit_consumption_last_day") || { electricityKVAH: 0, electricityShift: 'A', dieselLTR: 0, dieselShift: 'A', powerFactor: 0, cumulativeElectricity: 0, cumulativeDiesel: 0 },
    sales:                         p("f21_sales") || { dailySales: 0, cumulativeSales: 0 },
    training:                      p("f22_training_last_day") || { dailyHours: 0, cumulativeHours: 0, topic: '' },
    qualityRatios:                 p("f24_first_pass_ok") || { firstPassOKRatio: 0, firstPassCauseActions: [], pdiRatio: 0, pdiCauseActions: [] },
    supplierRejectionCount:        f26.count || 0,
    supplierRejections:            f26.items || [],
    pdiIssues:                     p("f27_pdi_issue") || { hasIssue: false, causeActions: [] },
    fieldComplaints:               p("f28_field_complaints") || { hasIssue: false, causeActions: [] },
    sopNonAdherence:               p("f29_sop_non_adherence") || { hasIssue: false, causeActions: [] },
    fixtureIssues:                 p("f30_fixture_issue") || { hasIssue: false, causeActions: [] },
    palletTrolleyIssues:           p("f31_pallet_trolley_issue") || { hasIssue: false, causeActions: [] },
    materialShortageIssue:         p("f32_material_shortage") || { hasIssue: false, quantity: 0, causeActions: [] },
    otherCriticalIssue:            f33.issue || { hasIssue: false, causeActions: [] },
    otherField1:                   f33.field1 || '',
    otherField2:                   f33.field2 || '',
  };
}

// ─── parse JSON fields from DB row (legacy) ───────────────────────────────────
function parseRow(row) {
  if (!row) return null;
  const out = { ...row };
  for (const col of DB_COLUMNS) {
    if (typeof out[col] === "string") {
      try { out[col] = JSON.parse(out[col]); } catch (_) { /* keep */ }
    }
  }
  return out;
}

// ─── CHECK date exists ────────────────────────────────────────────────────────
async function checkDateExists(report_date) {
  const [rows] = await pool.query(
    "SELECT id FROM daily_report WHERE report_date = ? LIMIT 1",
    [report_date]
  );
  return rows.length > 0;
}

// ─── CREATE / UPSERT ─────────────────────────────────────────────────────────
async function upsert(report_date, frontendData) {
  const month_key = report_date.slice(0, 7);
  const dbFields = toDb(frontendData);

  const insertCols = ["report_date", "month_key", "submitted_by", "submitted_at"];
  const insertVals = [report_date, month_key, frontendData.createdBy || null, new Date()];
  const updateClauses = [
    "month_key = VALUES(month_key)",
    "submitted_by = VALUES(submitted_by)",
    "submitted_at = VALUES(submitted_at)",
  ];

  for (const [col, val] of Object.entries(dbFields)) {
    insertCols.push(col);
    insertVals.push(JSON.stringify(val));
    updateClauses.push(`${col} = VALUES(${col})`);
  }

  const placeholders = insertCols.map(() => "?").join(", ");
  const sql = `
    INSERT INTO daily_report (${insertCols.join(", ")})
    VALUES (${placeholders})
    ON DUPLICATE KEY UPDATE ${updateClauses.join(", ")}
  `;
  const [result] = await pool.query(sql, insertVals);
  return result;
}

// ─── GET by date → returns frontend DailyEntry shape ─────────────────────────
async function getByDate(report_date) {
  const [rows] = await pool.query(
    "SELECT * FROM daily_report WHERE report_date = ?",
    [report_date]
  );
  return fromDb(rows[0]);
}

// ─── GET by month ─────────────────────────────────────────────────────────────
async function getByMonth(month_key) {
  const [rows] = await pool.query(
    "SELECT * FROM daily_report WHERE month_key = ? ORDER BY report_date ASC",
    [month_key]
  );
  return rows.map(r => ({ ...parseRow(r), _raw: r }));
}

// ─── GET range (returns raw rows for analytics) ───────────────────────────────
async function getByRange(from, to) {
  const [rows] = await pool.query(
    "SELECT * FROM daily_report WHERE report_date BETWEEN ? AND ? ORDER BY report_date ASC",
    [from, to]
  );
  return rows.map(parseRow);
}

// ─── GET last record before date (for cumulative calcs) ──────────────────────
async function getLastRecordBeforeDate(report_date) {
  const [rows] = await pool.query(
    `SELECT * FROM daily_report WHERE report_date < ? ORDER BY report_date DESC LIMIT 1`,
    [report_date]
  );
  return parseRow(rows[0]);
}

// ─── UPDATE specific field ────────────────────────────────────────────────────
async function updateField(report_date, fieldName, fieldData) {
  if (!DB_COLUMNS.includes(fieldName)) throw new Error(`Unknown field: ${fieldName}`);
  const [result] = await pool.query(
    `UPDATE daily_report SET ${fieldName} = ?, updated_at = NOW() WHERE report_date = ?`,
    [JSON.stringify(fieldData), report_date]
  );
  return result;
}

// ─── DELETE ───────────────────────────────────────────────────────────────────
async function remove(report_date) {
  const [result] = await pool.query(
    "DELETE FROM daily_report WHERE report_date = ?",
    [report_date]
  );
  return result;
}

// ─── LIST (paginated) ─────────────────────────────────────────────────────────
async function list({ page = 1, limit = 30 } = {}) {
  const offset = (page - 1) * limit;
  const [rows] = await pool.query(
    "SELECT id, report_date, month_key, submitted_by, submitted_at, updated_at FROM daily_report ORDER BY report_date DESC LIMIT ? OFFSET ?",
    [limit, offset]
  );
  const [[{ total }]] = await pool.query("SELECT COUNT(*) AS total FROM daily_report");
  return { data: rows, total, page, limit };
}

module.exports = {
  getLastRecordBeforeDate, upsert, getByDate, getByMonth, getByRange,
  updateField, remove, list, checkDateExists, toDb, fromDb,
  ALL_FIELDS: DB_COLUMNS,
};
