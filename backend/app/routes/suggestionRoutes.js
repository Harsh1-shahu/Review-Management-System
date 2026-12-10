const express = require('express');
const { body } = require('express-validator');

const {
  createSuggestion,
  getSuggestions,
  updateSuggestion,
  deleteSuggestion,
  seedDefaultSuggestions,
} = require('../controllers/suggestionController');

const {
  protect,
  authorize,
} = require('../middleware/authMiddleware');

const validateRequest = require(
  '../middleware/validationMiddleware'
);

const router = express.Router();

router.use(
  protect,
  authorize('company')
);

// Create suggestion
router.post(
  '/',
  [
    body('rating')
      .isInt({ min: 1, max: 5 })
      .withMessage(
        'Rating must be an integer between 1 and 5'
      ),

    body('text')
      .trim()
      .notEmpty()
      .withMessage(
        'Suggestion text is required'
      ),
  ],
  validateRequest,
  createSuggestion
);

// Get company suggestions
router.get(
  '/',
  getSuggestions
);

// Seed default suggestions
router.post(
  '/seed-defaults',
  seedDefaultSuggestions
);

// Update suggestion
router.put(
  '/:id',
  [
    body('rating')
      .optional()
      .isInt({ min: 1, max: 5 })
      .withMessage(
        'Rating must be an integer between 1 and 5'
      ),

    body('text')
      .optional()
      .trim()
      .notEmpty()
      .withMessage(
        'Suggestion text is required'
      ),

    body('isActive')
      .optional()
      .isBoolean()
      .withMessage(
        'isActive must be true or false'
      ),
  ],
  validateRequest,
  updateSuggestion
);

// Delete suggestion
router.delete(
  '/:id',
  deleteSuggestion
);

module.exports = router;