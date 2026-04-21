const User = require("../models/user.model");

/**
 * Middleware to check if user is authenticated via cookie
 */
async function protect(req, res, next) {
  try {
    const userId = req.cookies.auth_token;
    
    if (!userId) {
      return res.status(401).json({ success: false, message: "Not authenticated. Please log in." });
    }

    const user = await User.findByUserId(userId);
    if (!user) {
      return res.status(401).json({ success: false, message: "Invalid session. Please log in again." });
    }

    // Attach user to request object
    req.user = user;
    next();
  } catch (error) {
    console.error("Auth middleware error:", error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
}

module.exports = {
  protect
};
