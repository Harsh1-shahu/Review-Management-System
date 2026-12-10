const express = require('express');

const {
  getMyDashboard,
  getMyProfile,
  getMyQrCode,
  getMyActivity,
} = require('../controllers/employeeSelfController');

const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

// Every route below is for the logged-in employee's own data only.
router.use(protect, authorize('employee'));

router.get('/dashboard', getMyDashboard);
router.get('/profile', getMyProfile);
router.get('/qrcode', getMyQrCode);
router.get('/activity', getMyActivity);

module.exports = router;
