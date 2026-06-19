/**
 * bootstrap.js
 * Run once: npm run bootstrap
 * Creates both tables and seeds default master data.
 * Safe to re-run — uses IF NOT EXISTS and INSERT IGNORE throughout.
 */

require("dotenv").config({ path: require("path").resolve(__dirname, "../.env") });
const mysql = require("mysql2/promise");

async function bootstrap() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || "localhost",
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    multipleStatements: true,
  });

  console.log("Connected to MySQL.");

  await conn.query(`CREATE DATABASE IF NOT EXISTS \`${process.env.DB_NAME || "daily_report_db"}\``);
  await conn.query(`USE \`${process.env.DB_NAME || "daily_report_db"}\``);
  console.log("Database ready.");

  // ─────────────────────────────────────────────────────────────────────
  // TABLE 1 — daily_report
  // ─────────────────────────────────────────────────────────────────────
  await conn.query(`
    CREATE TABLE IF NOT EXISTS daily_report (
      id            CHAR(36)     NOT NULL DEFAULT (UUID()),
      report_date   DATE         NOT NULL,
      month_key     VARCHAR(7)   NOT NULL COMMENT 'YYYY-MM',
      submitted_by  TEXT,
      submitted_at  TIMESTAMP    NULL DEFAULT NULL,
      updated_at    TIMESTAMP    NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

      f01_accident                  JSON COMMENT 'Accident/Incident/Near Miss',
      f02_customer_rejection        JSON COMMENT 'Customer Rejection',
      f03_production                JSON COMMENT 'Production',
      f04_cycle_time                JSON COMMENT 'Cycle Time',
      f05_per_man_per_day           JSON COMMENT 'Per Man Per Day Prop Shaft Qty',
      f06_ot_hours_last_day         JSON COMMENT 'OT Hours Last Day',
      f07_ot_hours_cumulative       JSON COMMENT 'Cumulative OT Hours',
      f08_dispatch                  JSON COMMENT 'Dispatch',
      f09_prod_plan_adherence       JSON COMMENT 'Production Plan Adherence %',
      f10_otif_adherence            JSON COMMENT 'OTIF Schedule Adherence %',
      f11_prod_hours_loss           JSON COMMENT 'Production Hours Loss (Material Shortage)',
      f12_line_quality_issue        JSON COMMENT 'Line Quality Issue',
      f13_poor_incoming_material    JSON COMMENT 'Line Affected Poor Incoming Material',
      f14_absenteeism               JSON COMMENT 'Unauthorised Absenteeism',
      f15_machine_breakdown         JSON COMMENT 'Machine Breakdown',
      f16_unit_consumption_last_day JSON COMMENT 'Unit Consumption Last Day KVAH',
      f17_unit_consumption_ytd      JSON COMMENT 'Unit Consumption Till Date',
      f18_diesel_last_day           JSON COMMENT 'Diesel Consumption Last Day LTR',
      f19_diesel_ytd                JSON COMMENT 'Diesel Consumption Till Date',
      f20_power_factor              JSON COMMENT 'Power Factor',
      f21_sales                     JSON COMMENT 'Sales Values',
      f22_training_last_day         JSON COMMENT 'Training Hours Last Day',
      f23_training_ytd              JSON COMMENT 'Cumulative Training Hours',
      f24_first_pass_ok             JSON COMMENT '1st Pass OK Ratio',
      f25_first_pass_pdi            JSON COMMENT '1st Pass OK Ratio PDI',
      f26_supplier_rejection        JSON COMMENT 'Supplier Rejection',
      f27_pdi_issue                 JSON COMMENT 'PDI Issue',
      f28_field_complaints          JSON COMMENT 'Field Complaints',
      f29_sop_non_adherence         JSON COMMENT 'SOP Non-adherence LPA Audit',
      f30_fixture_issue             JSON COMMENT 'Line Issue Stop Due to Fixtures',
      f31_pallet_trolley_issue      JSON COMMENT 'Pallet Trolley Issue',
      f32_material_shortage         JSON COMMENT 'Material Shortage Issue',
      f33_other_critical_issue      JSON COMMENT 'Other Critical Issue',
      f34_otherField1               JSON COMMENT 'Other Field 1',
      f35_otherField2               JSON COMMENT 'Other Field 2',

      PRIMARY KEY (id),
      UNIQUE KEY uq_report_date (report_date),
      KEY idx_month_key (month_key)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);
  console.log("Table daily_report: ready.");

  // ─────────────────────────────────────────────────────────────────────
  // TABLE 2 — master_data
  // ─────────────────────────────────────────────────────────────────────
  await conn.query(`
    CREATE TABLE IF NOT EXISTS master_data (
      id         INT UNSIGNED  NOT NULL AUTO_INCREMENT,
      list_key   VARCHAR(64)   NOT NULL COMMENT 'customers | suppliers | machines | departments | part_types | field_owners | dept_owners | employees',
      items      JSON          NOT NULL COMMENT 'Array of strings or objects',
      updated_at TIMESTAMP     NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

      PRIMARY KEY (id),
      UNIQUE KEY uq_list_key (list_key)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);
  console.log("Table master_data: ready.");

  // ─────────────────────────────────────────────────────────────────────
  // TABLE 3 — users
  // ─────────────────────────────────────────────────────────────────────
  await conn.query(`
    CREATE TABLE IF NOT EXISTS users (
      id         CHAR(36)     NOT NULL DEFAULT (UUID()),
      name       VARCHAR(255) NOT NULL,
      email      VARCHAR(255) NOT NULL,
      user_id    VARCHAR(64)  NOT NULL,
      password   VARCHAR(255) NOT NULL,
      created_at TIMESTAMP    NULL DEFAULT CURRENT_TIMESTAMP,

      PRIMARY KEY (id),
      UNIQUE KEY uq_user_id (user_id),
      UNIQUE KEY uq_email (email)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);
  console.log("Table users: ready.");

  // ─────────────────────────────────────────────────────────────────────
  // TABLE 4 — daily_report_draft
  // ─────────────────────────────────────────────────────────────────────
  await conn.query(`
    CREATE TABLE IF NOT EXISTS daily_report_draft (
      id           INT AUTO_INCREMENT PRIMARY KEY,
      session_id   VARCHAR(64)  NOT NULL UNIQUE COMMENT 'Browser-generated UUID stored in localStorage',
      report_date  DATE         NOT NULL,
      data         LONGTEXT     NOT NULL COMMENT 'Full DailyEntry JSON from frontend',
      updated_at   TIMESTAMP    DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_session (session_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);
  console.log("Table daily_report_draft: ready.");

  // ─────────────────────────────────────────────────────────────────────
  // TABLE 5 — attendance  (NEW)
  // ─────────────────────────────────────────────────────────────────────
  await conn.query(`
    CREATE TABLE IF NOT EXISTS attendance (
      id               INT AUTO_INCREMENT PRIMARY KEY,
      attendance_date  DATE         NOT NULL,
      type             ENUM('working','holiday') NOT NULL DEFAULT 'working',
      holiday_name     VARCHAR(200) NULL    COMMENT 'Filled only when type=holiday',
      records          JSON         NULL    COMMENT 'Array of {emp_code, name, status: P|A|H}',
      created_at       TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
      updated_at       TIMESTAMP    DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY uq_attendance_date (attendance_date),
      INDEX idx_att_date (attendance_date)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);
  console.log("Table attendance: ready.");

  // ─────────────────────────────────────────────────────────────────────
  // SAFE ALTER — add any columns that might be missing from existing
  //              daily_report rows (idempotent: ignores duplicate column errors)
  // ─────────────────────────────────────────────────────────────────────
  const safeAlter = async (sql) => {
    try {
      await conn.query(sql);
    } catch (err) {
      // 1060 = Duplicate column name — already exists, safe to ignore
      if (err.errno !== 1060) throw err;
    }
  };

  await safeAlter(`ALTER TABLE daily_report ADD COLUMN f34_otherField1 JSON NULL COMMENT 'Other Field 1'`);
  await safeAlter(`ALTER TABLE daily_report ADD COLUMN f35_otherField2 JSON NULL COMMENT 'Other Field 2'`);
  console.log("daily_report ALTER checks: done.");

  // ─────────────────────────────────────────────────────────────────────
  // Seed default master data  (INSERT IGNORE = skip if already present)
  // ─────────────────────────────────────────────────────────────────────
  const seeds = [
    {
      list_key: "part_types",
      items: JSON.stringify([
        { id: "0", name: "Front", code: "FR", description: "Front part type", isActive: true },
        { id: "1", name: "Rear",  code: "RR", description: "Rear part type",  isActive: true },
        { id: "2", name: "I/A",  code: "IA", description: "Inter Axial part type", isActive: true },
      ]),
    },
    {
      list_key: "customers",
      items: JSON.stringify([
        { id: "1", name: "TML",     code: "TML", description: "Tata Motors Limited", isActive: true },
        { id: "2", name: "ALL ALW", code: "ALW", description: "", isActive: true },
        { id: "3", name: "ALL PNR", code: "PNR", description: "", isActive: true },
      ]),
    },
    {
      list_key: "suppliers",
      items: JSON.stringify([
        { id: "1", name: "Supplier A", code: "SUP-A", description: "Primary raw material supplier", isActive: true },
        { id: "2", name: "Supplier B", code: "SUP-B", description: "Secondary supplier", isActive: true },
        { id: "3", name: "Supplier C", code: "SUP-C", description: "Component supplier", isActive: true },
      ]),
    },
    {
      list_key: "machines",
      items: JSON.stringify([
        { id: "1",  name: "Cutting Machine",   code: "CUTTING",  department: "1",  description: "Cutting operations",    isActive: true },
        { id: "2",  name: "Chamfering Machine",code: "CHAMF",    department: "2",  description: "Chamfering operations", isActive: true },
        { id: "3",  name: "Phosphating Unit",  code: "PHOSP",    department: "3",  description: "Phosphating process",   isActive: true },
        { id: "4",  name: "Washing Unit",      code: "WASH",     department: "4",  description: "Washing operations",    isActive: true },
        { id: "5",  name: "Primo Machine",     code: "PRIMO",    department: "5",  description: "Primo operations",      isActive: true },
        { id: "6",  name: "Welding Manual",    code: "WELD-M",   department: "6",  description: "Manual welding",        isActive: true },
        { id: "7",  name: "Welding LF",        code: "WELD-LF",  department: "7",  description: "LF welding",            isActive: true },
        { id: "8",  name: "Welding Tack",      code: "WELD-TK",  department: "8",  description: "Tack welding",          isActive: true },
        { id: "9",  name: "Joint Front",       code: "JT-F",     department: "9",  description: "Front joint operations",isActive: true },
        { id: "10", name: "Joint Rear",        code: "JT-R",     department: "10", description: "Rear joint operations", isActive: true },
        { id: "11", name: "Joint IA",          code: "JT-IA",    department: "11", description: "IA joint operations",   isActive: true },
        { id: "12", name: "Steering Rear",     code: "STNG-R",   department: "12", description: "Rear steering operations", isActive: true },
        { id: "13", name: "Steering Front",    code: "STNG-F",   department: "13", description: "Front steering operations", isActive: true },
        { id: "14", name: "Final Assembly",    code: "F-ASSY",   department: "14", description: "Final assembly",        isActive: true },
        { id: "15", name: "Balancing Front",   code: "BAL-F",    department: "15", description: "Front balancing",       isActive: true },
        { id: "16", name: "Balancing Rear",    code: "BAL-R",    department: "16", description: "Rear balancing",        isActive: true },
        { id: "17", name: "Paint Shop",        code: "PAINT-S",  department: "17", description: "Painting operations",   isActive: true },
        { id: "18", name: "Forklift",          code: "FORKLIFT", department: "18", description: "Material handling",     isActive: true },
        { id: "19", name: "Crane",             code: "CRANE",    department: "19", description: "Lifting operations",    isActive: true },
        { id: "20", name: "Seal Press",        code: "S-PRESS",  department: "20", description: "Seal press operations", isActive: true },
        { id: "21", name: "Other Machine",     code: "OTHER",    department: "21", description: "Miscellaneous",         isActive: true },
        { id: "22", name: "B Cup Machine",     code: "B-CUP",    department: "22", description: "B Cup operations",      isActive: true },
        { id: "23", name: "Deadener Unit",     code: "DEADEN",   department: "23", description: "Deadener process",      isActive: true },
      ]),
    },
    {
      list_key: "departments",
      items: JSON.stringify([
        { id: "1",  name: "Human Resources",         code: "HR",     description: "HR department",         isActive: true },
        { id: "2",  name: "Quality Assurance",        code: "QA",     description: "Quality department",    isActive: true },
        { id: "3",  name: "Production",               code: "PRD",    description: "Production department", isActive: true },
        { id: "4",  name: "Sales",                    code: "SALES",  description: "Sales department",      isActive: true },
        { id: "5",  name: "Purchase",                 code: "PURC",   description: "Procurement department",isActive: true },
        { id: "6",  name: "Maintenance",              code: "MAINT",  description: "Maintenance department",isActive: true },
        { id: "7",  name: "Service",                  code: "SERV",   description: "Service department",    isActive: true },
        { id: "8",  name: "Quality Management System",code: "QMS",    description: "QMS department",        isActive: true },
        { id: "9",  name: "Engineering",              code: "ENG",    description: "Engineering department", isActive: true },
        { id: "10", name: "Planning",                 code: "PLAN",   description: "Planning department",   isActive: true },
        { id: "11", name: "Others",                   code: "OTHERS", description: "Other activities",      isActive: true },
      ]),
    },
    {
      list_key: "cumulative_data",
      items: JSON.stringify([
        { cumulativeOT: 0 },
        { cumulativeElectricity: 0 },
        { cumulativeDiesel: 0 },
        { cumulativeTrainingHours: 0 },
        { cumulativesales: 0 },
      ]),
    },
    {
      list_key: "dept_owners",
      items: JSON.stringify([
        { sl: 1,  name: "Ashish",   email: "ashish.tiwari1@rsbglobal.com" },
        { sl: 2,  name: "Sudhir",   email: "sudhir.sahoo@rsbglobal.com" },
        { sl: 3,  name: "Brijesh",  email: "brijesh.singh@rsbglobal.com" },
        { sl: 4,  name: "Brijesh",  email: "brijesh.singh@rsbglobal.com" },
        { sl: 5,  name: "Brijesh",  email: "brijesh.singh@rsbglobal.com" },
        { sl: 6,  name: "Brijesh",  email: "brijesh.singh@rsbglobal.com" },
        { sl: 7,  name: "Brijesh",  email: "brijesh.singh@rsbglobal.com" },
        { sl: 8,  name: "OM",       email: "om.chand@rsbglobal.com" },
        { sl: 9,  name: "Rakesh",   email: "rakesh.pal@rsbglobal.com" },
        { sl: 10, name: "OM",       email: "om.chand@rsbglobal.com" },
        { sl: 11, name: "Dipti",    email: "dipti.das@rsbglobal.com" },
        { sl: 12, name: "Dipti",    email: "dipti.das@rsbglobal.com" },
        { sl: 13, name: "Sudhir",   email: "sudhir.sahoo@rsbglobal.com" },
        { sl: 14, name: "Ashish",   email: "ashish.tiwari1@rsbglobal.com" },
        { sl: 15, name: "Avinash",  email: "avinash.choudhary@rsbglobal.com" },
        { sl: 16, name: "Avinash",  email: "avinash.choudhary@rsbglobal.com" },
        { sl: 17, name: "Avinash",  email: "avinash.choudhary@rsbglobal.com" },
        { sl: 18, name: "Avinash",  email: "avinash.choudhary@rsbglobal.com" },
        { sl: 19, name: "OM",       email: "om.chand@rsbglobal.com" },
        { sl: 20, name: "Ashish",   email: "ashish.tiwari1@rsbglobal.com" },
        { sl: 21, name: "Sudhir",   email: "sudhir.sahoo@rsbglobal.com" },
        { sl: 22, name: "Abhishek", email: "abhishek.pal@rsbglobal.com" },
        { sl: 23, name: "Sudhir",   email: "sudhir.sahoo@rsbglobal.com" },
        { sl: 24, name: "Sudhir",   email: "sudhir.sahoo@rsbglobal.com" },
        { sl: 25, name: "Vikash",   email: "vikas.kumar@rsbglobal.com" },
        { sl: 26, name: "Shantanu", email: "santanu.singh@rsbglobal.com" },
        { sl: 27, name: "Nihar",    email: "nihar.khuntia@rsbglobal.com" },
        { sl: 28, name: "Rupesh",   email: "Rupesh.pandey@rsbglobal.com" },
        { sl: 29, name: "Dipti",    email: "dipti.das@rsbglobal.com" },
      ]),
    },
    // ── NEW: employees (used by attendance system) ─────────────────────
    {
      list_key: "employees",
      items: JSON.stringify([
        { id: "emp-1",  emp_code: "10006460", name: "Anaad Yadav",           nickname: "Anaad",      department: "Material" },
        { id: "emp-2",  emp_code: "10000449", name: "Dipti Ranjan Das",      nickname: "Dipti",      department: "Purchase" },
        { id: "emp-3",  emp_code: "10004930", name: "Om Chand",              nickname: "Om",         department: "Sales" },
        { id: "emp-4",  emp_code: "10004529", name: "Rakesh Kr. Pal",        nickname: "Rakesh",     department: "Production" },
        { id: "emp-5",  emp_code: "10004408", name: "Gaurav Kumar(O)",       nickname: "Gaurav",     department: "Production" },
        { id: "emp-6",  emp_code: "10001807", name: "Brijesh Singh",         nickname: "Brijesh",    department: "Production" },
        { id: "emp-7",  emp_code: "10004360", name: "Dharmendra Kumar(O)",   nickname: "Dharmendra", department: "Production" },
        { id: "emp-8",  emp_code: "10000450", name: "Sanjay Kumar",          nickname: "Sanjay",     department: "Maintenance" },
        { id: "emp-9",  emp_code: "10005521", name: "Sitesh Patnaik",        nickname: "Sitesh",     department: "Maintenance" },
        { id: "emp-10", emp_code: "10005848", name: "Avinash Choudhary",     nickname: "Avinash",    department: "Maintenance" },
        { id: "emp-11", emp_code: "10001405", name: "Sudhir Sahoo",          nickname: "Sudhir",     department: "Quality" },
        { id: "emp-12", emp_code: "10006605", name: "Abhishek Pal",          nickname: "Abhishek",   department: "Quality" },
        { id: "emp-13", emp_code: "10006606", name: "Ambuj Singh",           nickname: "Ambuj",      department: "Development" },
        { id: "emp-14", emp_code: "10001497", name: "Nihar Khuntia",         nickname: "Nihar",      department: "Development" },
        { id: "emp-15", emp_code: "10004237", name: "Rupesh Kr. Pandey",     nickname: "Rupesh",     department: "Planning" },
        { id: "emp-16", emp_code: "10006680", name: "Shantanu Singh",        nickname: "Shantanu",   department: "QMS" },
        { id: "emp-17", emp_code: "HR-001",   name: "Ashish Tiwari/Smriti", nickname: "Ashish",     department: "HR" },
      ]),
    },
  ];

  for (const seed of seeds) {
    await conn.query(
      `INSERT IGNORE INTO master_data (list_key, items) VALUES (?, ?)`,
      [seed.list_key, seed.items]
    );
  }
  console.log("Master data seeded (INSERT IGNORE — existing rows untouched).");

  // ── Seed default user ────────────────────────────────────────────────
  await conn.query(`
    INSERT IGNORE INTO users (name, email, user_id, password)
    VALUES (?, ?, ?, ?)
  `, ["Admin User", "admin@example.com", "admin", "admin"]);
  console.log("Default admin user seeded.");

  await conn.end();
  console.log("\nBootstrap complete ✓\n");
  console.log("Tables created / verified:");
  console.log("  ✓ daily_report");
  console.log("  ✓ master_data  (with employees seed)");
  console.log("  ✓ users");
  console.log("  ✓ daily_report_draft");
  console.log("  ✓ attendance");
}

bootstrap().catch((err) => {
  console.error("Bootstrap failed:", err);
  process.exit(1);
});
