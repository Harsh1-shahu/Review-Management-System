const express = require('express');

const {
  getCompanyReviewHistory,
  getCompanyReviewStats,
  getEmployeeReviewHistory,
  getReviewHistoryById,
  getCompanyReviewSessionStats,
} = require('../controllers/reviewController');

const {
  protect,
  authorize,
} = require('../middleware/authMiddleware');

const router = express.Router();

router.use(
  protect,
  authorize('company')
);

// Review history
router.get(
  '/',
  getCompanyReviewHistory
);

// Review statistics
router.get(
  '/stats',
  getCompanyReviewStats
);

// Review session statistics
router.get(
  '/sessions/stats',
  getCompanyReviewSessionStats
);

// Employee-specific review history
router.get(
  '/employee/:id',
  getEmployeeReviewHistory
);

// Single review history record
router.get(
  '/:id',
  getReviewHistoryById
);

module.exports = router;