const express = require('express');
const { body } = require('express-validator');
const {
  getCompanyDashboard,
  getCompanyProfile,
  updateCompanyProfile
} = require('../controllers/companyController');
const { protect, authorize } = require('../middleware/authMiddleware');
const validateRequest = require('../middleware/validationMiddleware');
const { uploadLogo } = require('../middleware/uploadMiddleware');

const router = express.Router();

router.use(protect, authorize('company'));

router.get('/dashboard', getCompanyDashboard);
router.get('/profile', getCompanyProfile);

router.put(
  '/profile',
  uploadLogo,
  [
    body('googleReviewUrl')
      .optional({ checkFalsy: true })
      .isURL()
      .withMessage('googleReviewUrl must be a valid URL')
  ],
  validateRequest,
  updateCompanyProfile
);

module.exports = router;