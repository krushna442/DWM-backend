const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/draftReport.controller");

// GET    /api/draft/:sessionId   → get current draft for session
// POST   /api/draft/:sessionId   → create or update draft  { report_date, data }
// DELETE /api/draft/:sessionId   → clear draft after final save

router.get("/:sessionId", ctrl.getDraft);
router.post("/:sessionId", ctrl.saveDraft);
router.delete("/:sessionId", ctrl.deleteDraft);

module.exports = router;
