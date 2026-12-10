const asyncHandler = require('../utils/asyncHandler');
const Employee = require('../models/Employee');
const Company = require('../models/Company');
const generateToken = require('../utils/generateToken');
const { sendSuccess } = require('../utils/apiResponse');

// @route   POST /api/employee/auth/login
// @access  Public
const loginEmployee = asyncHandler(async (req, res) => {
  const { loginId, password } = req.body;

  const loginValue = (loginId || '').toLowerCase().trim();

  const employee = await Employee.findOne({
    loginId: loginValue,
  }).select('+password');

  if (!employee || !(await employee.matchPassword(password))) {
    res.status(401);
    throw new Error('Invalid login ID or password');
  }

  if (!employee.isActive) {
    res.status(403);
    throw new Error(
      'This employee account has been deactivated. Please contact your company admin.'
    );
  }

  const company = await Company.findById(employee.company);

  if (!company || !company.isActive) {
    res.status(403);
    throw new Error(
      'Your company account is inactive. Please contact your company admin.'
    );
  }

  const token = generateToken({
    id: employee._id,
    accessType: 'Employee',
    companyId: employee.company.toString(),
  });

  sendSuccess(res, 200, 'Login successful', {
    token,
    employee: {
      id: employee._id,
      name: employee.name,
      designation: employee.designation,
      loginId: employee.loginId,
      mustChangePassword: employee.mustChangePassword,
      accessType: 'Employee',
      companyId: employee.company,
      companyName: company.name,
    },
  });
});

// @route   GET /api/employee/auth/me
// @access  Private (employee)
const getEmployeeProfile = asyncHandler(async (req, res) => {
  sendSuccess(res, 200, 'Employee profile fetched successfully', {
    employee: req.user,
  });
});

// @route   PUT /api/employee/auth/change-password
// @access  Private (employee)
const changeEmployeePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const employee = await Employee.findById(req.user._id).select('+password');

  if (!(await employee.matchPassword(currentPassword))) {
    res.status(401);
    throw new Error('Current password is incorrect');
  }

  employee.password = newPassword;
  employee.mustChangePassword = false;

  await employee.save();

  sendSuccess(res, 200, 'Password updated successfully');
});

module.exports = {
  loginEmployee,
  getEmployeeProfile,
  changeEmployeePassword,
};
