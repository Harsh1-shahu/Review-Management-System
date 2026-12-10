const asyncHandler = require('../utils/asyncHandler');

const EmployeeQRCode = require('../models/EmployeeQRCode');

const { sendSuccess } = require('../utils/apiResponse');

const { generateReviews } = require('../services/geminiService');

// POST /api/public/review/:qrToken/ai-suggestions
//
// Public, same trust model as the rest of the customer QR flow:
// company is resolved from the QR token on the server.
//
// This endpoint only generates review text.
// It does not create a Review, session, or redirect.

const generateAiReviews = asyncHandler(async (req, res) => {
  const rating = Number(req.body.rating);

  // Validate rating
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    res.status(400);
    throw new Error('Rating must be an integer between 1 and 5');
  }

  // Resolve QR code and company from server-side data
  const qrCode = await EmployeeQRCode.findOne({
    qrToken: req.params.qrToken,
    isActive: true,
  })
    .populate('employeeId', 'isActive')
    .populate('companyId', 'name businessType category isActive');

  // Validate QR, employee and company
  if (
    !qrCode ||
    !qrCode.employeeId ||
    !qrCode.companyId ||
    !qrCode.employeeId.isActive ||
    !qrCode.companyId.isActive
  ) {
    res.status(404);
    throw new Error('Invalid or inactive QR code');
  }

  const company = qrCode.companyId;

  let reviews;

  try {
    reviews = await generateReviews({
      companyName: company.name,
      businessType: company.businessType,
      category: company.category,
      rating,
    });
  } catch (error) {
    console.error('[AI CONTROLLER ERROR]', {
      name: error?.name,
      message: error?.message,
      status: error?.status,
      code: error?.code,
    });

    // Keep customer-facing response safe
    if (error?.name === 'AiError') {
      res.status(error.status || 502);
      throw error;
    }

    res.status(502);
    throw new Error('AI suggestions are temporarily unavailable.');
  }

  sendSuccess(
    res,
    200,
    'AI review suggestions generated',
    {
      rating,
      reviews,
    }
  );
});

module.exports = {
  generateAiReviews,
};