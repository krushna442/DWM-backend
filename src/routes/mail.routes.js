const express = require("express");
const router = express.Router();
const { notifyOwner } = require("../controllers/mail.controller");

// POST /api/mail/notify → Send notification email to section owner
router.post("/notify", notifyOwner);

module.exports = router;
