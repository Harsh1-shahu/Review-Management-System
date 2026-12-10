// Wraps an async Express route handler so any thrown error / rejected
// promise is forwarded to next(err) and handled by the centralized
// error middleware, instead of needing a try/catch in every controller.
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = asyncHandler;
