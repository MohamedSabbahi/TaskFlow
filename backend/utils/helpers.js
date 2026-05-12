/**
 * ─── Helpers ─────────────────────────────────────────────
 * Shared utility functions.
 */
const jwt = require('jsonwebtoken');

/**
 * Generate a signed JWT for a user.
 * @param {string} id – User ObjectId
 * @returns {string} Signed JWT
 */
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

module.exports = { generateToken };
