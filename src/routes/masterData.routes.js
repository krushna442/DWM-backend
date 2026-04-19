const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/masterData.controller");

// ── Master Data ──────────────────────────────────────────────────────────────
// GET    /api/master                     → get all lists
// GET    /api/master/:listKey            → get one list (customers|suppliers|machines|departments|part_types|field_owners)
// PUT    /api/master/:listKey            → replace entire list
// POST   /api/master/:listKey/items      → add single item to list
// DELETE /api/master/:listKey/items      → remove single item from list

router.get("/", ctrl.getAll);
router.get("/:listKey", ctrl.getOne);
router.put("/:listKey", ctrl.replaceList);
router.post("/:listKey/items", ctrl.addItem);
router.delete("/:listKey/items", ctrl.removeItem);

module.exports = router;
