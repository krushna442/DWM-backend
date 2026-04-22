require("dotenv").config({ path: require("path").resolve(__dirname, "../.env") });
const mysql = require("mysql2/promise");

const OWNERS = [
  { name: '', email: '' },
  { name: 'Ashish', email: 'ashish.tiwari1@rsbglobal.com' },
  { name: 'Sudhir', email: 'sudhir.sahoo@rsbglobal.com' },
  { name: 'Brijesh', email: 'brijesh.singh@rsbglobal.com' },
  { name: 'Brijesh', email: 'brijesh.singh@rsbglobal.com' },
  { name: 'Brijesh', email: 'brijesh.singh@rsbglobal.com' },
  { name: 'Brijesh', email: 'brijesh.singh@rsbglobal.com' },
  { name: 'Brijesh', email: 'brijesh.singh@rsbglobal.com' },
  { name: 'OM', email: 'om.chand@rsbglobal.com' },
  { name: 'Rakesh', email: 'rakesh.pal@rsbglobal.com' },
  { name: 'OM', email: 'om.chand@rsbglobal.com' },
  { name: 'Dipti', email: 'dipti.das@rsbglobal.com' },
  { name: 'Dipti', email: 'dipti.das@rsbglobal.com' },
  { name: 'Sudhir', email: 'sudhir.sahoo@rsbglobal.com' },
  { name: 'Ashish', email: 'ashish.tiwari1@rsbglobal.com' },
  { name: 'Avinash', email: 'avinash.choudhary@rsbglobal.com' },
  { name: 'Avinash', email: 'avinash.choudhary@rsbglobal.com' },
  { name: 'Avinash', email: 'avinash.choudhary@rsbglobal.com' },
  { name: 'Avinash', email: 'avinash.choudhary@rsbglobal.com' },
  { name: 'OM', email: 'om.chand@rsbglobal.com' },
  { name: 'Ashish', email: 'ashish.tiwari1@rsbglobal.com' },
  { name: 'Sudhir', email: 'sudhir.sahoo@rsbglobal.com' },
  { name: 'Abhishek', email: 'abhishek.pal@rsbglobal.com' },
  { name: 'Sudhir', email: 'sudhir.sahoo@rsbglobal.com' },
  { name: 'Sudhir', email: 'sudhir.sahoo@rsbglobal.com' },
  { name: 'Vikash', email: 'vikas.kumar@rsbglobal.com' },
  { name: 'Shantanu', email: 'santanu.singh@rsbglobal.com' },
  { name: 'Nihar', email: 'nihar.khuntia@rsbglobal.com' },
  { name: 'Rupesh', email: 'Rupesh.pandey@rsbglobal.com' },
  { name: 'Dipti', email: 'dipti.das@rsbglobal.com' },
  { name: 'Manager', email: '' },
].map((o, idx) => ({ ...o, sl: idx + 1 }));

async function seed() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || "localhost",
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME || "daily_report_db",
  });

  console.log("Connected to database.");

  const list_key = "dept_owners";
  const items = JSON.stringify(OWNERS);

  await conn.query(
    `INSERT INTO master_data (list_key, items) VALUES (?, ?)
     ON DUPLICATE KEY UPDATE items = VALUES(items), updated_at = NOW()`,
    [list_key, items]
  );

  console.log(`Successfully seeded ${OWNERS.length} department owners.`);
  await conn.end();
}

seed().catch((err) => {
  console.error("Seeding failed:", err);
  process.exit(1);
});
