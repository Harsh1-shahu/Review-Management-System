const crypto = require('crypto');

// Generates a random, readable-enough temporary password (hex string).
// Used when Master Admin creates a company without supplying a password,
// and when resetting a company's password.
const generatePassword = (length = 10) => {
  return crypto.randomBytes(16).toString('hex').slice(0, length);
};

module.exports = generatePassword;
