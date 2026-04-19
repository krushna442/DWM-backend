async function computeCumulativeFields(report_date, data, DailyReport) {
  const currentMonth = report_date.slice(0, 7);

  const lastRecord = await DailyReport.getLastRecordBeforeDate(report_date);

  // helper
  const sameMonth = lastRecord && lastRecord.month_key === currentMonth;

  // ─── Diesel ─────────────────────────────────────────────
  if (data.f18_diesel_last_day?.quantity_ltr !== undefined) {
    let prev = 0;

    if (sameMonth && lastRecord?.f19_diesel_ytd?.cumulative_ltr != null) {
      prev = lastRecord.f19_diesel_ytd.cumulative_ltr;
    }

    const today = data.f18_diesel_last_day.quantity_ltr;

    data.f19_diesel_ytd = {
      owner_name: data.f18_diesel_last_day.owner_name,
      owner_email: data.f18_diesel_last_day.owner_email,
      cumulative_ltr: prev + today
    };
  }

  // ─── Unit Consumption ───────────────────────────────────
  if (data.f16_unit_consumption_last_day?.units_kvah !== undefined) {
    let prev = 0;

    if (sameMonth && lastRecord?.f17_unit_consumption_ytd?.cumulative_kvah != null) {
      prev = lastRecord.f17_unit_consumption_ytd.cumulative_kvah;
    }

    const today = data.f16_unit_consumption_last_day.units_kvah;

    data.f17_unit_consumption_ytd = {
      owner_name: data.f16_unit_consumption_last_day.owner_name,
      owner_email: data.f16_unit_consumption_last_day.owner_email,
      cumulative_kvah: prev + today
    };
  }

  // ─── OT Hours ───────────────────────────────────────────
  if (data.f06_ot_hours_last_day?.entries) {
    let prev = 0;

    if (sameMonth && lastRecord?.f07_ot_hours_cumulative?.cumulative_hours != null) {
      prev = lastRecord.f07_ot_hours_cumulative.cumulative_hours;
    }

    const today = data.f06_ot_hours_last_day.entries
      .reduce((sum, e) => sum + (e.ot_hours || 0), 0);

    data.f07_ot_hours_cumulative = {
      owner_name: data.f06_ot_hours_last_day.owner_name,
      owner_email: data.f06_ot_hours_last_day.owner_email,
      cumulative_hours: prev + today
    };
  }

  // ─── Training ───────────────────────────────────────────
  if (data.f22_training_last_day?.training_minutes !== undefined) {
    let prev = 0;

    if (sameMonth && lastRecord?.f23_training_ytd?.cumulative_minutes != null) {
      prev = lastRecord.f23_training_ytd.cumulative_minutes;
    }

    const today = data.f22_training_last_day.training_minutes;

    data.f23_training_ytd = {
      owner_name: data.f22_training_last_day.owner_name,
      owner_email: data.f22_training_last_day.owner_email,
      cumulative_minutes: prev + today
    };
  }

  // ─── Sales ──────────────────────────────────────────────
  if (data.f21_sales?.last_day_lakhs !== undefined) {
    let prev = 0;

    if (sameMonth && lastRecord?.f21_sales?.cumulative_lakhs != null) {
      prev = lastRecord.f21_sales.cumulative_lakhs;
    }

    data.f21_sales.cumulative_lakhs =
      prev + data.f21_sales.last_day_lakhs;
  }

  return data;
}

module.exports = { computeCumulativeFields };