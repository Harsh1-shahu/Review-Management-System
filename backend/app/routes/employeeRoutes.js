const express = require('express');
const { body } = require('express-validator');

const {
  createEmployee,
  getEmployees,
  getEmployeeById,
  updateEmployee,
  toggleEmployeeStatus,
  deleteEmployee,
  resetEmployeeLogin,
  getEmployeeQrCode,
  regenerateEmployeeQrCode,
} = require('../controllers/employeeController');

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

// Create employee
router.post(
  '/',
  [
    body('name')
      .trim()
      .notEmpty()
      .withMessage(
        'Employee name is required'
      ),

    body('email')
      .optional({ checkFalsy: true })
      .isEmail()
      .withMessage(
        'Employee email must be valid'
      ),

    body('phone')
      .optional({ checkFalsy: true })
      .trim(),

    body('designation')
      .optional({ checkFalsy: true })
      .trim(),
  ],
  validateRequest,
  createEmployee
);

// Employee list
router.get(
  '/',
  getEmployees
);

// Employee details
router.get(
  '/:id',
  getEmployeeById
);

// Update employee
router.put(
  '/:id',
  [
    body('name')
      .optional({ checkFalsy: true })
      .trim()
      .notEmpty()
      .withMessage(
        'Employee name cannot be empty'
      ),

    body('email')
      .optional({ checkFalsy: true })
      .isEmail()
      .withMessage(
        'Employee email must be valid'
      ),

    body('phone')
      .optional({ checkFalsy: true })
      .trim(),

    body('designation')
      .optional({ checkFalsy: true })
      .trim(),
  ],
  validateRequest,
  updateEmployee
);

// Activate / deactivate employee
router.patch(
  '/:id/status',
  [
    body('isActive')
      .optional()
      .isBoolean()
      .withMessage(
        'isActive must be true or false'
      ),
  ],
  validateRequest,
  toggleEmployeeStatus
);

// Delete employee
router.delete(
  '/:id',
  deleteEmployee
);

// Reset / backfill employee login credentials
router.put(
  '/:id/reset-password',
  resetEmployeeLogin
);

// Get employee QR
router.get(
  '/:id/qrcode',
  getEmployeeQrCode
);

// Regenerate employee QR
router.post(
  '/:id/qrcode/regenerate',
  regenerateEmployeeQrCode
);

module.exports = router;