const MasterData = require("../models/masterData.model");
const R = require("../utils/response");

// GET /api/master
async function getAll(req, res) {
  try {
    const data = await MasterData.getAll();
    return R.ok(res, data);
  } catch (err) {
    return R.serverError(res, err);
  }
}

// GET /api/master/:listKey
async function getOne(req, res) {
  try {
    const data = await MasterData.getByKey(req.params.listKey);
    if (!data) return R.notFound(res, `List not found: ${req.params.listKey}`);
    return R.ok(res, data);
  } catch (err) {
    return R.serverError(res, err);
  }
}

// PUT /api/master/:listKey
// Replace entire list
async function replaceList(req, res) {
  try {
    const { items } = req.body;
    if (!Array.isArray(items)) return R.error(res, "items must be an array");
    await MasterData.upsert(req.params.listKey, items);
    const updated = await MasterData.getByKey(req.params.listKey);
    return R.ok(res, updated);
  } catch (err) {
    if (err.message.startsWith("Invalid list_key")) return R.error(res, err.message);
    return R.serverError(res, err);
  }
}

// POST /api/master/:listKey/items
// Add a single item to a list
async function addItem(req, res) {
  try {
    const { item } = req.body;

    if (!item || typeof item !== "object") {
      return R.error(res, "item must be an object");
    }

    await MasterData.addItem(req.params.listKey, item);
    const updated = await MasterData.getByKey(req.params.listKey);

    return R.ok(res, updated);
  } catch (err) {
    if (
      err.message.startsWith("Invalid list_key") ||
      err.message.startsWith("List not found")
    ) {
      return R.error(res, err.message);
    }
    return R.serverError(res, err);
  }
}

// DELETE /api/master/:listKey/items
// Remove a single item from a list  (send item in body)
async function removeItem(req, res) {
  try {
    const { id } = req.body;

    if (!id) return R.error(res, "id is required");

    await MasterData.removeItem(req.params.listKey, id);
    const updated = await MasterData.getByKey(req.params.listKey);

    return R.ok(res, updated);
  } catch (err) {
    if (err.message.startsWith("List not found")) {
      return R.error(res, err.message);
    }
    return R.serverError(res, err);
  }
}

module.exports = { getAll, getOne, replaceList, addItem, removeItem };
