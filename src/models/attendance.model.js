const pool = require("../config/db");

/**
 * Parse JSON records field safely.
 */
function parseRow(row) {
  if (!row) return null;
  return {
    ...row,
    records:
      typeof row.records === "string"
        ? JSON.parse(row.records)
        : row.records ?? [],
  };
}

/**
 * Fetch a single attendance record by date (YYYY-MM-DD).
 */
async function getByDate(date) {
  const [rows] = await pool.query(
    "SELECT * FROM attendance WHERE attendance_date = ?",
    [date]
  );
  return parseRow(rows[0]) || null;
}

/**
 * Fetch all attendance records for a given month (YYYY-MM).
 */
async function getByMonth(yearMonth) {
  const [rows] = await pool.query(
    "SELECT * FROM attendance WHERE DATE_FORMAT(attendance_date, '%Y-%m') = ? ORDER BY attendance_date ASC",
    [yearMonth]
  );
  return rows.map(parseRow);
}

/**
 * Upsert an attendance record.
 * @param {string} date - YYYY-MM-DD
 * @param {'working'|'holiday'} type
 * @param {string|null} holidayName
 * @param {Array|null} records - [{emp_code, name, status}]
 */
async function upsert(date, type, holidayName = null, records = null) {
  const [result] = await pool.query(
    `INSERT INTO attendance (attendance_date, type, holiday_name, records)
     VALUES (?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       type = VALUES(type),
       holiday_name = VALUES(holiday_name),
       records = VALUES(records),
       updated_at = NOW()`,
    [date, type, holidayName, records ? JSON.stringify(records) : null]
  );
  return result;
}

/**
 * Fetch all attendance records (most recent first, limited).
 */
async function getAll(limit = 100) {
  const [rows] = await pool.query(
    "SELECT * FROM attendance ORDER BY attendance_date DESC LIMIT ?",
    [limit]
  );
  return rows.map(parseRow);
}

module.exports = { getByDate, getByMonth, upsert, getAll };
