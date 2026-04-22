const MasterData = require("../models/masterData.model");
const R = require("../utils/response");

const LIST_KEY = "dept_owners";

// GET /api/dept-owners
async function getAll(req, res) {
  try {
    const data = await MasterData.getByKey(LIST_KEY);
    if (!data) return R.ok(res, []);
    
    // Sort items by sl
    const sortedItems = [...data.items].sort((a, b) => (a.sl || 0) - (b.sl || 0));
    return R.ok(res, sortedItems);
  } catch (err) {
    return R.serverError(res, err);
  }
}

// PUT /api/dept-owners
// Replace entire list
async function updateAll(req, res) {
  try {
    const { items } = req.body;
    if (!Array.isArray(items)) return R.error(res, "items must be an array");
    
    await MasterData.upsert(LIST_KEY, items);
    const updated = await MasterData.getByKey(LIST_KEY);
    return R.ok(res, updated.items);
  } catch (err) {
    return R.serverError(res, err);
  }
}

// PATCH /api/dept-owners/:sl
// Update a single owner by serial number
async function updateOne(req, res) {
  try {
    const sl = parseInt(req.params.sl);
    const { name, email } = req.body;
    
    if (isNaN(sl)) return R.error(res, "Invalid sl number");

    const data = await MasterData.getByKey(LIST_KEY);
    if (!data) return R.notFound(res, "Department owners list not found");

    const items = data.items;
    const idx = items.findIndex((i) => i.sl === sl);

    if (idx >= 0) {
      items[idx] = { ...items[idx], name: name ?? items[idx].name, email: email ?? items[idx].email };
    } else {
      // Add new if not exists? Or error?
      // Based on the user request, these are specific rows.
      items.push({ sl, name, email });
    }

    await MasterData.upsert(LIST_KEY, items);
    return R.ok(res, items[idx >= 0 ? idx : items.length - 1]);
  } catch (err) {
    return R.serverError(res, err);
  }
}

module.exports = { getAll, updateAll, updateOne };
