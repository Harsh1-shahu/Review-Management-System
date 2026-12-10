const express = require('express');
const { body } = require('express-validator');

const {
  loginEmployee,
  getEmployeeProfile,
  changeEmployeePassword,
} = require('../controllers/employeeAuthController');

const { protect, authorize } = require('../middleware/authMiddleware');
const validateRequest = require('../middleware/validationMiddleware');

const router = express.Router();

router.post(
  '/login',
  [
    body('loginId').trim().notEmpty().withMessage('Login ID is required'),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  validateRequest,
  loginEmployee
);

router.get('/me', protect, authorize('employee'), getEmployeeProfile);

router.put(
  '/change-password',
  protect,
  authorize('employee'),
  [
    body('currentPassword')
      .notEmpty()
      .withMessage('Current password is required'),
    body('newPassword')
      .isLength({ min: 6 })
      .withMessage('New password must be at least 6 characters'),
  ],
  validateRequest,
  changeEmployeePassword
);

module.exports = router;
