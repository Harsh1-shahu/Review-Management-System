const express = require('express');
const { body } = require('express-validator');

const {
  createCompany,
  getCompanies,
  getCompanyById,
  updateCompany,
  resetCompanyPassword,
  toggleCompanyStatus,
  deleteCompany,
  getCompanyEmployees,
  getAdminDashboardStats,
} = require('../controllers/adminCompanyController');

const { protect, authorize } = require('../middleware/authMiddleware');
const validateRequest = require('../middleware/validationMiddleware');
const { uploadLogo } = require('../middleware/uploadMiddleware');

const router = express.Router();

// Every route below is master-admin only
router.use(protect, authorize('admin'));
router.get('/dashboard', getAdminDashboardStats);
router.get('/dashboard/stats', getAdminDashboardStats);

router.post(
  '/companies',
  uploadLogo,
  [
    body('name')
      .trim()
      .notEmpty()
      .withMessage('Company name is required'),

    body('companyCode')
      .trim()
      .notEmpty()
      .withMessage('Company code is required'),

    body('loginId')
      .trim()
      .notEmpty()
      .withMessage('Company login ID is required'),

    body('email')
      .isEmail()
      .withMessage('A valid email is required'),

    body('password')
      .optional({ checkFalsy: true })
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters'),

    body('googleReviewUrl')
      .optional({ checkFalsy: true })
      .isURL()
      .withMessage('googleReviewUrl must be a valid URL'),
  ],
  validateRequest,
  createCompany
);

router.get('/companies', getCompanies);

router.get('/companies/:id', getCompanyById);

router.put('/companies/:id', uploadLogo, updateCompany);

router.patch('/companies/:id/status', toggleCompanyStatus);

router.put(
  '/companies/:id/reset-password',
  resetCompanyPassword
);

router.delete('/companies/:id', deleteCompany);

router.get(
  '/companies/:id/employees',
  getCompanyEmployees
);

module.exports = router;