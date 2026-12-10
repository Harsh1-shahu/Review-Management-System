const { validationResult } = require('express-validator');

// Runs after an array of express-validator chains. If any failed,
// responds 400 with a combined message instead of letting the request
// reach the controller.
const validateRequest = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(400);
    const message = errors
      .array()
      .map((e) => `${e.path}: ${e.msg}`)
      .join('; ');
    return next(new Error(message));
  }
  next();
};

module.exports = validateRequest;
