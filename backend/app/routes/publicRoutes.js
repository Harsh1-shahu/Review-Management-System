const express = require('express');

const {
  getEmployeeForReview,
  getSuggestionsByRating,
  startReviewSession,
  selectReviewRating,
  selectReviewSuggestion,
  markReviewCopied,
  markGoogleRedirected,
  completeReviewSession,
  getQrImage,
} = require('../controllers/publicController');

const {
  generateAiReviews,
} = require('../controllers/aiReviewController');

const {
  body,
} = require('express-validator');

const validateRequest = require(
  '../middleware/validationMiddleware'
);

const router = express.Router();

// Customer scans employee QR
router.get(
  '/review/:qrToken',
  getEmployeeForReview
);

// Get suggestions for selected rating
router.get(
  '/review/:qrToken/suggestions/:rating',
  getSuggestionsByRating
);

// Start review session
router.post(
  '/review/:qrToken/session',
  startReviewSession
);

// Select rating
router.post(
  '/review/session/:sessionToken/rating',
  [
    body('rating')
      .isInt({ min: 1, max: 5 })
      .withMessage(
        'Rating must be an integer between 1 and 5'
      ),
  ],
  validateRequest,
  selectReviewRating
);

// Select suggestion
router.post(
  '/review/session/:sessionToken/suggestion',
  [
    body('suggestionId')
      .isMongoId()
      .withMessage('Invalid suggestionId'),
  ],
  validateRequest,
  selectReviewSuggestion
);

// Customer copied review
router.post(
  '/review/session/:sessionToken/copied',
  markReviewCopied
);

// Customer redirected to Google
router.post(
  '/review/session/:sessionToken/google-redirect',
  markGoogleRedirected
);

// Complete review flow
router.post(
  '/review/session/:sessionToken/complete',
  completeReviewSession
);

// AI generated review suggestions (text only, nothing is saved)
router.post(
  '/review/:qrToken/ai-suggestions',
  [
    body('rating')
      .isInt({ min: 1, max: 5 })
      .withMessage(
        'Rating must be an integer between 1 and 5'
      ),
  ],
  validateRequest,
  generateAiReviews
);

// QR image
router.get(
  '/qrcode/:qrToken',
  getQrImage
);

module.exports = router;