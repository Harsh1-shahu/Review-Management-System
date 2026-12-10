// Sends a consistent success envelope across every endpoint:
// { success: true, message, data: {...} }
const sendSuccess = (res, statusCode, message, data = null) => {
  res.status(statusCode).json({
    success: true,
    message,
    data,
  });
};

module.exports = { sendSuccess };
