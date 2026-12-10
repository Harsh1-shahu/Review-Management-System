const asyncHandler = require('../utils/asyncHandler');
const Company = require('../models/Company');
const generateToken = require('../utils/generateToken');
const { sendSuccess } = require('../utils/apiResponse');

// @route   POST /api/company/auth/login
// @access  Public
const loginCompany = asyncHandler(async (req, res) => {
  const { loginId, email, password } = req.body;

  const loginValue = (loginId || email || '').toLowerCase().trim();

  const company = await Company.findOne({
    $or: [
      { loginId: loginValue },
      { email: loginValue },
    ],
  }).select('+password');

  if (!company || !(await company.matchPassword(password))) {
    res.status(401);
    throw new Error('Invalid login ID/email or password');
  }

  if (!company.isActive) {
    res.status(403);
    throw new Error(
      'This company account has been deactivated. Please contact the administrator.'
    );
  }

  const token = generateToken({
    id: company._id,
    accessType: 'Company',
    companyId: company._id.toString(),
  });

  sendSuccess(res, 200, 'Login successful', {
    token,
    company: {
      id: company._id,
      name: company.name,
      companyCode: company.companyCode,
      loginId: company.loginId,
      email: company.email,
      googleReviewUrl: company.googleReviewUrl,
      mustChangePassword: company.mustChangePassword,
      accessType: 'Company',
      companyId: company._id,
    },
  });
});

// @route   GET /api/company/auth/me
// @access  Private (company)
const getCompanyProfile = asyncHandler(async (req, res) => {
  sendSuccess(res, 200, 'Company profile fetched successfully', {
    company: req.user,
  });
});

// @route   PUT /api/company/auth/change-password
// @access  Private (company)
const changeCompanyPassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const company = await Company.findById(req.user._id).select('+password');

  if (!company) {
    res.status(404);
    throw new Error('Company account not found');
  }

  if (!(await company.matchPassword(currentPassword))) {
    res.status(401);
    throw new Error('Current password is incorrect');
  }

  company.password = newPassword;
  company.mustChangePassword = false;

  await company.save();

  sendSuccess(res, 200, 'Password updated successfully');
});

module.exports = {
  loginCompany,
  getCompanyProfile,
  changeCompanyPassword,
};