const User = require("../models/user.model");

/**
 * Login user and set cookie
 */
async function login(req, res) {
  try {
    const { user_id, password } = req.body;

    if (!user_id || !password) {
      return res.status(400).json({ success: false, message: "User ID and password are required" });
    }

    const user = await User.findByUserId(user_id);

    if (!user) {
      return res.status(401).json({ success: false, message: "Invalid credentials" });
    }

    // Explicitly requested: NO HASHING
    if (user.password !== password) {
      return res.status(401).json({ success: false, message: "Invalid credentials" });
    }

    // Set cookie
    res.cookie("auth_token", user.user_id, {
      httpOnly: true,
      secure: false, // Set to false for local development
      sameSite: "lax",
    });

    // Remove password from response
    const { password: _, ...userWithoutPassword } = user;

    res.json({
      success: true,
      message: "Logged in successfully",
      data: userWithoutPassword
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
}

/**
 * Get current user from session
 */
async function getMe(req, res) {
  try {
    const userId = req.cookies.auth_token;
    if (!userId) return res.status(401).json({ success: false, message: "Not authenticated" });

    const user = await User.findByUserId(userId);
    if (!user) return res.status(401).json({ success: false, message: "User not found" });

    const { password: _, ...userWithoutPassword } = user;
    res.json({ success: true, data: userWithoutPassword });
  } catch (error) {
    res.status(500).json({ success: false, message: "Internal server error" });
  }
}

/**
 * Logout user and clear cookie
 */
async function logout(req, res) {
  res.clearCookie("auth_token", {
    httpOnly: true,
    secure: false,
    sameSite: "lax"
  });
  res.json({ success: true, message: "Logged out successfully" });
}

module.exports = {
  login,
  getMe,
  logout
};
