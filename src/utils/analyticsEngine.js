/**
 * analyticsEngine.js
 * Reads DB rows (already JSON-parsed via parseRow) and computes analytics.
 * Field accessors match what toDb() actually stores — the frontend DailyEntry shape.
 */

function safeArr(val) { return Array.isArray(val) ? val : []; }
function safeNum(val) { return isNaN(Number(val)) ? 0 : Number(val); }

// ─── F01 Accident / Incident / Near Miss ──────────────────────────────────────
function f01(rows) {
  const typeCounts = {};
  const daily = [];

  for (const row of rows) {
    const d = row.f01_accident;
    const entries = safeArr(d?.entries);
    daily.push({ date: row.report_date, count: entries.reduce((s, e) => s + safeNum(e.count), 0) });
    for (const e of entries) {
      typeCounts[e.type] = (typeCounts[e.type] || 0) + safeNum(e.count);
    }
  }

  return {
    field: 'f01_accident',
    label: 'Accident / Incident / Near Miss',
    total_incidents: Object.values(typeCounts).reduce((s, v) => s + v, 0),
    by_type: Object.entries(typeCounts).map(([type, count]) => ({ type, count })),
    daily_trend: daily,
  };
}

// ─── F02 Customer Rejection ───────────────────────────────────────────────────
function f02(rows) {
  const byCustomer = {};
  const daily = [];

  for (const row of rows) {
    const d = row.f02_customer_rejection;
    const count = safeNum(d?.count);
    daily.push({ date: row.report_date, count });
    for (const item of safeArr(d?.items)) {
      byCustomer[item.customerId] = (byCustomer[item.customerId] || 0) + 1;
    }
  }

  return {
    field: 'f02_customer_rejection',
    label: 'Customer Rejection',
    by_customer: Object.entries(byCustomer).map(([customerId, count]) => ({ customerId, count })),
    daily_trend: daily,
    total: daily.reduce((s, d) => s + d.count, 0),
  };
}

// ─── F03 Production ───────────────────────────────────────────────────────────
function f03(rows) {
  const byPartType = {};
  const daily = [];

  for (const row of rows) {
    const parts = safeArr(row.f03_production);
    const target = parts.reduce((s, p) => s + safeNum(p.target), 0);
    const actual = parts.reduce((s, p) => s + safeNum(p.actual), 0);
    daily.push({ date: row.report_date, target, actual });
    for (const p of parts) {
      if (!byPartType[p.partTypeId]) byPartType[p.partTypeId] = { target: 0, actual: 0 };
      byPartType[p.partTypeId].target += safeNum(p.target);
      byPartType[p.partTypeId].actual += safeNum(p.actual);
    }
  }

  return {
    field: 'f03_production',
    label: 'Production',
    by_part_type: Object.entries(byPartType).map(([partTypeId, v]) => ({ partTypeId, ...v })),
    daily_trend: daily,
    cumulative_target: daily.reduce((s, d) => s + d.target, 0),
    cumulative_actual: daily.reduce((s, d) => s + d.actual, 0),
  };
}

// ─── F04 Cycle Time ───────────────────────────────────────────────────────────
function f04(rows) {
  const daily = [];
  let totalFront = 0, totalRear = 0, count = 0;

  for (const row of rows) {
    const d = row.f04_cycle_time;
    if (!d) { daily.push({ date: row.report_date, front: 0, rear: 0 }); continue; }
    totalFront += safeNum(d.front);
    totalRear  += safeNum(d.rear);
    count++;
    daily.push({ date: row.report_date, front: safeNum(d.front), rear: safeNum(d.rear) });
  }

  return {
    field: 'f04_cycle_time',
    label: 'Cycle Time',
    target_minutes: 2,
    avg_front: count ? +(totalFront / count).toFixed(2) : 0,
    avg_rear:  count ? +(totalRear  / count).toFixed(2) : 0,
    daily_trend: daily,
  };
}

// ─── F05 Per Man Per Day ──────────────────────────────────────────────────────
function f05(rows) {
  const daily = rows.map(row => ({
    date: row.report_date,
    target: safeNum(row.f05_per_man_per_day?.target),
    actual: safeNum(row.f05_per_man_per_day?.actual),
  }));
  const nonZero = daily.filter(d => d.actual > 0);
  return {
    field: 'f05_per_man_per_day',
    label: 'Per Man Per Day Qty',
    daily_trend: daily,
    avg_actual: nonZero.length ? +(nonZero.reduce((s, d) => s + d.actual, 0) / nonZero.length).toFixed(2) : 0,
  };
}

// ─── F06 OT Hours Last Day ────────────────────────────────────────────────────
function f06(rows) {
  const byDept = {};
  const daily = [];

  for (const row of rows) {
    const entries = safeArr(row.f06_ot_hours_last_day);
    const dayTotal = entries.reduce((s, e) => s + safeNum(e.hours), 0);
    daily.push({ date: row.report_date, total_ot: dayTotal });
    for (const e of entries) {
      byDept[e.departmentId] = (byDept[e.departmentId] || 0) + safeNum(e.hours);
    }
  }

  return {
    field: 'f06_ot_hours_last_day',
    label: 'OT Hours Last Day',
    by_department: Object.entries(byDept).map(([departmentId, total_hours]) => ({ departmentId, total_hours })),
    daily_trend: daily,
    total_ot_hours: daily.reduce((s, d) => s + d.total_ot, 0),
  };
}

// ─── F07 Cumulative OT Hours ──────────────────────────────────────────────────
function f07(rows) {
  const daily = rows.map(r => ({
    date: r.report_date,
    cumulative: safeNum(r.f07_ot_hours_cumulative?.todayCumulative),
    yesterday: safeNum(r.f07_ot_hours_cumulative?.yesterdayOT),
  }));
  const latest = daily[daily.length - 1];
  return {
    field: 'f07_ot_hours_cumulative',
    label: 'Cumulative OT Hours',
    current_cumulative: latest?.cumulative || 0,
    daily_trend: daily,
  };
}

// ─── F08 Dispatch ─────────────────────────────────────────────────────────────
function f08(rows) {
  const byCustomer = {};
  const daily = [];

  for (const row of rows) {
    const entries = safeArr(row.f08_dispatch);
    const dayTotal = entries.reduce((s, e) => s + safeNum(e.quantity), 0);
    daily.push({ date: row.report_date, total_qty: dayTotal });
    for (const e of entries) {
      byCustomer[e.customerId] = (byCustomer[e.customerId] || 0) + safeNum(e.quantity);
    }
  }

  return {
    field: 'f08_dispatch',
    label: 'Dispatch',
    by_customer: Object.entries(byCustomer).map(([customerId, total_qty]) => ({ customerId, total_qty })),
    daily_trend: daily,
    total_qty: daily.reduce((s, d) => s + d.total_qty, 0),
  };
}

// ─── F09 Production Plan Adherence ───────────────────────────────────────────
function f09(rows) {
  const daily = rows.map(r => ({
    date: r.report_date,
    target: safeNum(r.f09_prod_plan_adherence?.target ?? 95),
    actual: safeNum(r.f09_prod_plan_adherence?.actual),
  }));
  const nonZero = daily.filter(d => d.actual > 0);
  return {
    field: 'f09_prod_plan_adherence',
    label: 'Production Plan Adherence %',
    avg_actual: nonZero.length ? +(nonZero.reduce((s, d) => s + d.actual, 0) / nonZero.length).toFixed(2) : 0,
    below_target_days: daily.filter(d => d.actual < d.target && d.actual > 0).length,
    daily_trend: daily,
  };
}

// ─── F10 OTIF Adherence ───────────────────────────────────────────────────────
function f10(rows) {
  const daily = rows.map(r => ({
    date: r.report_date,
    target: safeNum(r.f10_otif_adherence?.target ?? 100),
    actual: safeNum(r.f10_otif_adherence?.actual),
  }));
  const nonZero = daily.filter(d => d.actual > 0);
  return {
    field: 'f10_otif_adherence',
    label: 'OTIF Schedule Adherence %',
    avg_actual: nonZero.length ? +(nonZero.reduce((s, d) => s + d.actual, 0) / nonZero.length).toFixed(2) : 0,
    missed_days: daily.filter(d => d.actual < d.target && d.actual > 0).length,
    daily_trend: daily,
  };
}

// ─── F11 Production Hours Loss ────────────────────────────────────────────────
function f11(rows) {
  const daily = rows.map(r => ({
    date: r.report_date,
    actual: safeNum(r.f11_prod_hours_loss?.actual),
  }));
  return {
    field: 'f11_prod_hours_loss',
    label: 'Production Hours Loss (Material Shortage)',
    total_hours_lost: daily.reduce((s, d) => s + d.actual, 0),
    daily_trend: daily,
  };
}

// ─── F12 Line Quality Issue ───────────────────────────────────────────────────
function f12(rows) {
  const daily = rows.map(r => ({
    date: r.report_date,
    actual: safeNum(r.f12_line_quality_issue?.actual),
  }));
  return {
    field: 'f12_line_quality_issue',
    label: 'Line Quality Issue',
    total_issues: daily.reduce((s, d) => s + d.actual, 0),
    daily_trend: daily,
  };
}

// ─── F13 Poor Incoming Material ───────────────────────────────────────────────
function f13(rows) {
  const daily = rows.map(r => ({
    date: r.report_date,
    actual: safeNum(r.f13_poor_incoming_material?.actual),
  }));
  return {
    field: 'f13_poor_incoming_material',
    label: 'Poor Incoming Material',
    total: daily.reduce((s, d) => s + d.actual, 0),
    daily_trend: daily,
  };
}

// ─── F14 Absenteeism ──────────────────────────────────────────────────────────
function f14(rows) {
  const daily = rows.map(r => ({
    date: r.report_date,
    actual: safeNum(r.f14_absenteeism?.actual),
  }));
  return {
    field: 'f14_absenteeism',
    label: 'Unauthorised Absenteeism',
    total: daily.reduce((s, d) => s + d.actual, 0),
    avg_per_day: daily.length ? +(daily.reduce((s, d) => s + d.actual, 0) / daily.length).toFixed(2) : 0,
    daily_trend: daily,
  };
}

// ─── F15 Machine Breakdown ────────────────────────────────────────────────────
function f15(rows) {
  const byMachine = {};
  const daily = [];

  for (const row of rows) {
    const d = row.f15_machine_breakdown;
    const actual = safeNum(d?.actual);
    daily.push({ date: row.report_date, actual });
    // If cause actions track machine
    for (const ca of safeArr(d?.causeActions)) {
      if (ca.machineId) {
        if (!byMachine[ca.machineId]) byMachine[ca.machineId] = { count: 0 };
        byMachine[ca.machineId].count++;
      }
    }
  }

  return {
    field: 'f15_machine_breakdown',
    label: 'Machine Breakdown',
    target_minutes: 30,
    by_machine: Object.entries(byMachine).map(([machineId, v]) => ({ machineId, ...v })),
    daily_trend: daily,
    total_minutes: daily.reduce((s, d) => s + d.actual, 0),
    days_exceeded: daily.filter(d => d.actual > 30).length,
  };
}

// ─── F16 Unit Consumption (KVAH) ─────────────────────────────────────────────
function f16(rows) {
  const daily = rows.map(r => ({
    date: r.report_date,
    electricityKVAH: safeNum(r.f16_unit_consumption_last_day?.electricityKVAH),
    cumulativeElectricity: safeNum(r.f16_unit_consumption_last_day?.cumulativeElectricity),
    dieselLTR: safeNum(r.f16_unit_consumption_last_day?.dieselLTR),
    cumulativeDiesel: safeNum(r.f16_unit_consumption_last_day?.cumulativeDiesel),
    powerFactor: safeNum(r.f16_unit_consumption_last_day?.powerFactor),
  }));
  const latest = daily[daily.length - 1];
  return {
    field: 'f16_unit_consumption_last_day',
    label: 'Unit & Diesel Consumption',
    total_kvah: daily.reduce((s, d) => s + d.electricityKVAH, 0),
    current_cumulative_kvah: latest?.cumulativeElectricity || 0,
    total_diesel_ltr: daily.reduce((s, d) => s + d.dieselLTR, 0),
    current_cumulative_diesel: latest?.cumulativeDiesel || 0,
    avg_power_factor: (() => {
      const nz = daily.filter(d => d.powerFactor > 0);
      return nz.length ? +(nz.reduce((s, d) => s + d.powerFactor, 0) / nz.length).toFixed(2) : 0;
    })(),
    daily_trend: daily,
  };
}

// ─── F21 Sales ────────────────────────────────────────────────────────────────
function f21(rows) {
  const daily = rows.map(r => ({
    date: r.report_date,
    dailySales: safeNum(r.f21_sales?.dailySales),
    cumulativeSales: safeNum(r.f21_sales?.cumulativeSales),
  }));
  const latest = daily[daily.length - 1];
  return {
    field: 'f21_sales',
    label: 'Sales Values',
    total_month_sales: daily.reduce((s, d) => s + d.dailySales, 0),
    current_cumulative_sales: latest?.cumulativeSales || 0,
    daily_trend: daily,
  };
}

// ─── F22 Training ─────────────────────────────────────────────────────────────
function f22(rows) {
  const daily = rows.map(r => ({
    date: r.report_date,
    dailyHours: safeNum(r.f22_training_last_day?.dailyHours),
    cumulativeHours: safeNum(r.f22_training_last_day?.cumulativeHours),
    topic: r.f22_training_last_day?.topic || '',
  }));
  const latest = daily[daily.length - 1];
  return {
    field: 'f22_training_last_day',
    label: 'Training Hours',
    total_hours: daily.reduce((s, d) => s + d.dailyHours, 0),
    current_cumulative_hours: latest?.cumulativeHours || 0,
    below_target_days: daily.filter(d => d.dailyHours < 0.5).length,
    daily_trend: daily,
  };
}

// ─── F24 1st Pass OK + PDI ────────────────────────────────────────────────────
function f24(rows) {
  const daily = rows.map(r => ({
    date: r.report_date,
    firstPassOKRatio: safeNum(r.f24_first_pass_ok?.firstPassOKRatio),
    pdiRatio: safeNum(r.f24_first_pass_ok?.pdiRatio),
  }));
  const nzFP  = daily.filter(d => d.firstPassOKRatio > 0);
  const nzPDI = daily.filter(d => d.pdiRatio > 0);
  return {
    field: 'f24_first_pass_ok',
    label: '1st Pass OK Ratio',
    avg_first_pass: nzFP.length  ? +(nzFP.reduce((s, d)  => s + d.firstPassOKRatio, 0) / nzFP.length).toFixed(2)  : 0,
    avg_pdi:        nzPDI.length ? +(nzPDI.reduce((s, d) => s + d.pdiRatio, 0) / nzPDI.length).toFixed(2) : 0,
    below_target_days: daily.filter(d => d.firstPassOKRatio > 0 && d.firstPassOKRatio < 100).length,
    daily_trend: daily,
  };
}

// ─── F26 Supplier Rejection ───────────────────────────────────────────────────
function f26(rows) {
  const bySupplier = {};
  const daily = [];

  for (const row of rows) {
    const d = row.f26_supplier_rejection;
    const count = safeNum(d?.count);
    daily.push({ date: row.report_date, count });
    for (const item of safeArr(d?.items)) {
      bySupplier[item.supplierId] = (bySupplier[item.supplierId] || 0) + 1;
    }
  }

  return {
    field: 'f26_supplier_rejection',
    label: 'Supplier Rejection',
    by_supplier: Object.entries(bySupplier).map(([supplierId, count]) => ({ supplierId, count })),
    daily_trend: daily,
    total: daily.reduce((s, d) => s + d.count, 0),
  };
}

// ─── F27 PDI Issue ────────────────────────────────────────────────────────────
function f27(rows) {
  const daily = rows.map(r => ({
    date: r.report_date,
    hasIssue: r.f27_pdi_issue?.hasIssue === true ? 1 : 0,
  }));
  return {
    field: 'f27_pdi_issue',
    label: 'PDI Issue',
    total_days_with_issues: daily.filter(d => d.hasIssue).length,
    daily_trend: daily,
  };
}

// ─── F28 Field Complaints ─────────────────────────────────────────────────────
function f28(rows) {
  const daily = rows.map(r => ({
    date: r.report_date,
    hasIssue: r.f28_field_complaints?.hasIssue === true ? 1 : 0,
  }));
  return {
    field: 'f28_field_complaints',
    label: 'Field Complaints',
    total_days_with_issues: daily.filter(d => d.hasIssue).length,
    daily_trend: daily,
  };
}

// ─── F29 SOP Non-adherence ────────────────────────────────────────────────────
function f29(rows) {
  const daily = rows.map(r => ({
    date: r.report_date,
    hasIssue: r.f29_sop_non_adherence?.hasIssue === true ? 1 : 0,
  }));
  return {
    field: 'f29_sop_non_adherence',
    label: 'SOP Non-adherence (LPA Audit)',
    total_days_with_issues: daily.filter(d => d.hasIssue).length,
    daily_trend: daily,
  };
}

// ─── F30 Fixture Issue ────────────────────────────────────────────────────────
function f30(rows) {
  const daily = rows.map(r => ({
    date: r.report_date,
    hasIssue: r.f30_fixture_issue?.hasIssue === true ? 1 : 0,
  }));
  return {
    field: 'f30_fixture_issue',
    label: 'Line Issue / Stop Due to Fixtures',
    total_days_with_issues: daily.filter(d => d.hasIssue).length,
    daily_trend: daily,
  };
}

// ─── F31 Pallet / Trolley Issue ───────────────────────────────────────────────
function f31(rows) {
  const daily = rows.map(r => ({
    date: r.report_date,
    hasIssue: r.f31_pallet_trolley_issue?.hasIssue === true ? 1 : 0,
  }));
  return {
    field: 'f31_pallet_trolley_issue',
    label: 'Pallet / Trolley Issue',
    total_days_with_issues: daily.filter(d => d.hasIssue).length,
    daily_trend: daily,
  };
}

// ─── F32 Material Shortage Issue ──────────────────────────────────────────────
function f32(rows) {
  const daily = rows.map(r => ({
    date: r.report_date,
    hasIssue: r.f32_material_shortage?.hasIssue === true ? 1 : 0,
    quantity: safeNum(r.f32_material_shortage?.quantity),
  }));
  return {
    field: 'f32_material_shortage',
    label: 'Material Shortage Issue',
    total_days_with_shortage: daily.filter(d => d.hasIssue).length,
    total_quantity: daily.reduce((s, d) => s + d.quantity, 0),
    daily_trend: daily,
  };
}

// ─── F33 Other Critical Issue ─────────────────────────────────────────────────
function f33(rows) {
  const daily = rows.map(r => ({
    date: r.report_date,
    hasIssue: r.f33_other_critical_issue?.issue?.hasIssue === true ? 1 : 0,
    field1: r.f33_other_critical_issue?.field1 || '',
    field2: r.f33_other_critical_issue?.field2 || '',
  }));
  return {
    field: 'f33_other_critical_issue',
    label: 'Other Critical Issue',
    total_days_with_issues: daily.filter(d => d.hasIssue).length,
    daily_trend: daily,
  };
}

// ─── computeAll ───────────────────────────────────────────────────────────────
function computeAll(rows) {
  return [
    f01(rows), f02(rows), f03(rows), f04(rows), f05(rows),
    f06(rows), f07(rows), f08(rows), f09(rows), f10(rows),
    f11(rows), f12(rows), f13(rows), f14(rows), f15(rows),
    f16(rows), f21(rows), f22(rows), f24(rows), f26(rows),
    f27(rows), f28(rows), f29(rows), f30(rows), f31(rows),
    f32(rows), f33(rows),
  ];
}

// ─── computeField ─────────────────────────────────────────────────────────────
const FIELD_FNS = {
  f01_accident:                f01,
  f02_customer_rejection:      f02,
  f03_production:              f03,
  f04_cycle_time:              f04,
  f05_per_man_per_day:         f05,
  f06_ot_hours_last_day:       f06,
  f07_ot_hours_cumulative:     f07,
  f08_dispatch:                f08,
  f09_prod_plan_adherence:     f09,
  f10_otif_adherence:          f10,
  f11_prod_hours_loss:         f11,
  f12_line_quality_issue:      f12,
  f13_poor_incoming_material:  f13,
  f14_absenteeism:             f14,
  f15_machine_breakdown:       f15,
  f16_unit_consumption_last_day: f16,
  f21_sales:                   f21,
  f22_training_last_day:       f22,
  f24_first_pass_ok:           f24,
  f26_supplier_rejection:      f26,
  f27_pdi_issue:               f27,
  f28_field_complaints:        f28,
  f29_sop_non_adherence:       f29,
  f30_fixture_issue:           f30,
  f31_pallet_trolley_issue:    f31,
  f32_material_shortage:       f32,
  f33_other_critical_issue:    f33,
};

function computeField(fieldName, rows) {
  const fn = FIELD_FNS[fieldName];
  if (!fn) throw new Error(`No analytics function for field: ${fieldName}`);
  return fn(rows);
}

module.exports = { computeAll, computeField };
