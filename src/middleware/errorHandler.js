// Global error handler — catches any unhandled errors thrown in routes
function errorHandler(err, req, res, next) {
  console.error("[ERROR]", err.message, err.stack);
  res.status(500).json({ success: false, message: "Internal server error" });
}

// 404 handler for unmatched routes
function notFound(req, res) {
  res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.originalUrl}` });
}

module.exports = { errorHandler, notFound };
