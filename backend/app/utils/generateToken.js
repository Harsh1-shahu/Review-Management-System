const jwt = require('jsonwebtoken');

const generateToken = ({ id, accessType, companyId, role }) => {
  const payload = {
    id,
    accessType,
  };

  // Company and Employee tokens both carry companyId so authMiddleware
  // can scope queries without trusting anything the client sends.
  if (companyId) {
    payload.companyId = companyId;
  }

  // Temporary backward compatibility
  if (role) {
    payload.role = role;
  }

  return jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || process.env.JWT_EXPIRES_IN || '7d',
  });
};

module.exports = generateToken;