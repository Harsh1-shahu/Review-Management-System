const express = require('express');
const { body } = require('express-validator');
const { loginAdmin, getAdminProfile, changeAdminPassword } = require('../controllers/adminAuthController');
const { protect, authorize } = require('../middleware/authMiddleware');
const validateRequest = require('../middleware/validationMiddleware');

const router = express.Router();

router.post(
  '/login',
  [
    body('email').isEmail().withMessage('A valid email is required'),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  validateRequest,
  loginAdmin
);

router.get('/me', protect, authorize('admin'), getAdminProfile);

router.put(
  '/change-password',
  protect,
  authorize('admin'),
  [
    body('currentPassword').notEmpty().withMessage('Current password is required'),
    body('newPassword').isLength({ min: 6 }).withMessage('New password must be at least 6 characters'),
  ],
  validateRequest,
  changeAdminPassword
);

module.exports = router;
