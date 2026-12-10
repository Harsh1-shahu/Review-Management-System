const express = require('express');
const { body } = require('express-validator');

const {
  loginCompany,
  getCompanyProfile,
  changeCompanyPassword,
} = require('../controllers/companyAuthController');

const {
  protect,
  authorize,
} = require('../middleware/authMiddleware');

const validateRequest = require('../middleware/validationMiddleware');

const router = express.Router();

router.post(
  '/login',
  [
    body('loginId')
      .trim()
      .notEmpty()
      .withMessage('Company login ID is required'),

    body('password')
      .notEmpty()
      .withMessage('Password is required'),
  ],
  validateRequest,
  loginCompany
);

router.get(
  '/me',
  protect,
  authorize('company'),
  getCompanyProfile
);

router.put(
  '/change-password',
  protect,
  authorize('company'),
  [
    body('currentPassword')
      .notEmpty()
      .withMessage('Current password is required'),

    body('newPassword')
      .isLength({ min: 6 })
      .withMessage(
        'New password must be at least 6 characters'
      ),
  ],
  validateRequest,
  changeCompanyPassword
);

module.exports = router;