const pool = require("../config/db");

const VALID_KEYS = ["part_types", "customers", "suppliers", "machines", "departments", "field_owners", "dept_owners", "employees"];

function parseItems(row) {
  if (!row) return null;
  return {
    ...row,
    items: typeof row.items === "string" ? JSON.parse(row.items) : row.items,
  };
}

async function getAll() {
  const [rows] = await pool.query("SELECT * FROM master_data ORDER BY list_key");
  return rows.map(parseItems);
}

async function getByKey(list_key) {
  const [rows] = await pool.query("SELECT * FROM master_data WHERE list_key = ?", [list_key]);
  return parseItems(rows[0]);
}

async function upsert(list_key, items) {
  if (!VALID_KEYS.includes(list_key)) throw new Error(`Invalid list_key: ${list_key}`);
  const [result] = await pool.query(
    `INSERT INTO master_data (list_key, items) VALUES (?, ?)
     ON DUPLICATE KEY UPDATE items = VALUES(items), updated_at = NOW()`,
    [list_key, JSON.stringify(items)]
  );
  return result;
}

// Add a single item to a list
async function addItem(list_key, item) {
  const current = await getByKey(list_key);
  if (!current) throw new Error(`List not found: ${list_key}`);

  const items = current.items;

  if (list_key === "field_owners") {
    const idx = items.findIndex((o) => o.field === item.field);
    if (idx >= 0) items[idx] = item;
    else items.push(item);
  } else {
    // ✅ Use ID-based logic for objects
    const idx = items.findIndex((i) => i.id === item.id);

    if (idx >= 0) {
      items[idx] = item; // update existing
    } else {
      items.push(item); // add new
    }
  }

  return upsert(list_key, items);
}

// Remove a single item from a list
async function removeItem(list_key, itemId) {
  const current = await getByKey(list_key);
  if (!current) throw new Error(`List not found: ${list_key}`);

  let items = current.items;

  if (list_key === "field_owners") {
    items = items.filter((o) => o.field !== itemId);
  } else {
    // ✅ Remove by ID
    items = items.filter((i) => i.id !== itemId);
  }

  return upsert(list_key, items);
}

module.exports = { getAll, getByKey, upsert, addItem, removeItem, VALID_KEYS };
