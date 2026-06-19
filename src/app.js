require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");
const cookieParser = require("cookie-parser");

const dailyReportRoutes = require("./routes/dailyReport.routes");
const analyticsRoutes = require("./routes/analytics.routes");
const masterDataRoutes = require("./routes/masterData.routes");
const draftRoutes = require("./routes/draftReport.routes");
const mailRoutes = require("./routes/mail.routes");
const authRoutes = require("./routes/auth.routes");
const deptOwnerRoutes = require("./routes/deptOwner.routes");
const attendanceRoutes = require("./routes/attendance.routes");
const { errorHandler, notFound } = require("./middleware/errorHandler");
const app = express();

// ── Middleware ────────────────────────────────────────────────────────────────
app.use(cors({
  origin: "http://localhost:5173",
  credentials: true
}));
app.use(express.json({ limit: "5mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// ── Health check ──────────────────────────────────────────────────────────────
app.get("/health", (req, res) => {
  res.json({ success: true, message: "Daily Report API is running", timestamp: new Date().toISOString() });
});

// ── Routes ────────────────────────────────────────────────────────────────────
app.use("/api/auth", authRoutes);
app.use("/api/reports", dailyReportRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/master", masterDataRoutes);
app.use("/api/draft", draftRoutes);
app.use("/api/mail", mailRoutes);
app.use("/api/dept-owners", deptOwnerRoutes);
app.use("/api/attendance", attendanceRoutes);

// ── Serve React Build ─────────────────────────────────────────────────────────
app.use(express.static(path.join(__dirname, "../dist")));

app.get(/.*/, (req, res, next) => {
  if (req.path.startsWith("/api/")) return next();
  res.sendFile(path.join(__dirname, "../dist", "index.html"));
});

// ── 404 + Error handler ───────────────────────────────────────────────────────
app.use(notFound);
app.use(errorHandler);

// ── Start server ──────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`\n🚀 Daily Report API running on http://localhost:${PORT}`);
  console.log(`   Health: http://localhost:${PORT}/health`);
  console.log(`   Reports: http://localhost:${PORT}/api/reports`);
  console.log(`   Analytics: http://localhost:${PORT}/api/analytics`);
  console.log(`   Master Data: http://localhost:${PORT}/api/master\n`);
});

module.exports = app;
