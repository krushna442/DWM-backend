const pool = require("../config/db");

async function findByUserId(user_id) {
  const [rows] = await pool.query(
    "SELECT * FROM users WHERE user_id = ?",
    [user_id]
  );
  return rows[0];
}

async function create(userData) {
  const { name, email, user_id, password } = userData;
  const [result] = await pool.query(
    "INSERT INTO users (name, email, user_id, password) VALUES (?, ?, ?, ?)",
    [name, email, user_id, password]
  );
  return result;
}

module.exports = {
  findByUserId,
  create,
};
