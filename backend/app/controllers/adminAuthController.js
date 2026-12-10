const asyncHandler = require('../utils/asyncHandler');
const Admin = require('../models/Admin');
const generateToken = require('../utils/generateToken');
const { sendSuccess } = require('../utils/apiResponse');

// @route   POST /api/admin/auth/login
// @access  Public
const loginAdmin = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const admin = await Admin.findOne({
    email: email.toLowerCase(),
  }).select('+password');

  if (!admin || !(await admin.matchPassword(password))) {
    res.status(401);
    throw new Error('Invalid email or password');
  }

  if (!admin.isActive) {
    res.status(403);
    throw new Error('This admin account has been deactivated');
  }

  const token = generateToken({
    id: admin._id,
    accessType: 'MasterAdmin',
  });

  sendSuccess(res, 200, 'Login successful', {
    token,
    admin: {
      id: admin._id,
      name: admin.name,
      email: admin.email,
      accessType: 'MasterAdmin',
    },
  });
});

// @route   GET /api/admin/auth/me
// @access  Private (admin)
const getAdminProfile = asyncHandler(async (req, res) => {
  sendSuccess(res, 200, 'Admin profile fetched successfully', {
    admin: req.user,
  });
});

// @route   PUT /api/admin/auth/change-password
// @access  Private (admin)
const changeAdminPassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const admin = await Admin.findById(req.user._id).select('+password');

  if (!(await admin.matchPassword(currentPassword))) {
    res.status(401);
    throw new Error('Current password is incorrect');
  }

  admin.password = newPassword;
  await admin.save();

  sendSuccess(res, 200, 'Password updated successfully');
});

module.exports = {
  loginAdmin,
  getAdminProfile,
  changeAdminPassword,
};