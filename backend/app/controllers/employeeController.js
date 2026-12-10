const asyncHandler = require('../utils/asyncHandler');
const Employee = require('../models/Employee');
const EmployeeQRCode = require('../models/EmployeeQRCode');
const ReviewHistory = require('../models/ReviewHistory');
const qrService = require('../services/qrService');
const generatePassword = require('../utils/generatePassword');
const { generateUniqueEmployeeLoginId } = require('../utils/generateLoginId');
const { sendSuccess } = require('../utils/apiResponse');

// POST /api/company/employees
const createEmployee = asyncHandler(async (req, res) => {
  const { name, email, phone, designation } = req.body;
  const companyId = req.companyId || req.user._id;

 const qrToken = await qrService.generateUniqueQrCode(EmployeeQRCode);
const reviewUrl = qrService.buildReviewUrl(qrToken);
const qrCodeImage = await qrService.generateQrDataUrl(reviewUrl);

  // Auto-generate the employee's own login credentials, the same way
  // Master Admin generates a password when creating a Company.
  const loginId = await generateUniqueEmployeeLoginId(Employee, name);
  const generatedPassword = generatePassword(8);

 const employee = await Employee.create({
    company: companyId,
    name,
    email,
    phone,
    designation,
    qrCode: qrToken,
    loginId,
    password: generatedPassword,
    mustChangePassword: true,
  });


  const employeeQRCode = await EmployeeQRCode.create({
  employeeId: employee._id,
  companyId,
  qrToken,
  reviewUrl,
  isActive: true
});

  employee.qrCode = qrToken;
  employee.qrCodeImage = qrCodeImage;
  await employee.save();

  sendSuccess(res, 201, 'Employee created successfully', {
    employee,
    qrCode: {
      id: employeeQRCode._id,
      qrToken: employeeQRCode.qrToken,
      reviewUrl: employeeQRCode.reviewUrl,
      qrCodeImage,
      isActive: employeeQRCode.isActive,
    },
    // Shown once, right after creation, so the company can hand these
    // to the employee. Never retrievable again after this response —
    // use the reset-password endpoint if they're lost.
    credentials: {
      loginId,
      password: generatedPassword,
    },
  });
});

// GET /api/company/employees
const getEmployees = asyncHandler(async (req, res) => {
  const { search, isActive, page = 1, limit = 20 } = req.query;
  const companyId = req.companyId || req.user._id;
  const query = { company: companyId };

  if (search) {
    query.name = { $regex: search, $options: 'i' };
  }

  if (isActive !== undefined) {
    query.isActive = isActive === 'true';
  }

  const pageNum = Math.max(parseInt(page, 10) || 1, 1);
  const limitNum = Math.min(Math.max(parseInt(limit, 10) || 20, 1), 100);

  const [employees, total] = await Promise.all([
    Employee.find(query)
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum),
    Employee.countDocuments(query),
  ]);

  const employeeIds = employees.map((employee) => employee._id);

  const qrCodes = await EmployeeQRCode.find({
    companyId,
    employeeId: { $in: employeeIds },
  }).sort({ createdAt: -1 });

  const qrMap = new Map();

  qrCodes.forEach((qr) => {
    const key = qr.employeeId.toString();
    if (!qrMap.has(key)) {
      qrMap.set(key, qr);
    }
  });

  const result = employees.map((employee) => {
    const employeeData = employee.toJSON();
    const qr = qrMap.get(employee._id.toString());

    employeeData.qr = qr
      ? {
          id: qr._id,
          qrToken: qr.qrToken,
          reviewUrl: qr.reviewUrl,
          isActive: qr.isActive,
        }
      : null;

    return employeeData;
  });

  sendSuccess(res, 200, 'Employees fetched successfully', {
    employees: result,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      pages: Math.ceil(total / limitNum) || 1,
    },
  });
});

// GET /api/company/employees/:id
const getEmployeeById = asyncHandler(async (req, res) => {
  const companyId = req.companyId || req.user._id;

  const employee = await Employee.findOne({
    _id: req.params.id,
    company: companyId,
  });

  if (!employee) {
    res.status(404);
    throw new Error('Employee not found');
  }

  const [reviewCount, qrCode] = await Promise.all([
    ReviewHistory.countDocuments({
      employeeId: employee._id,
      companyId,
    }),
    EmployeeQRCode.findOne({
      employeeId: employee._id,
      companyId,
    }).sort({ createdAt: -1 }),
  ]);

  sendSuccess(res, 200, 'Employee fetched successfully', {
    employee,
    reviewCount,
    qrCode,
  });
});

// PUT /api/company/employees/:id
const updateEmployee = asyncHandler(async (req, res) => {
  const companyId = req.companyId || req.user._id;

  const employee = await Employee.findOne({
    _id: req.params.id,
    company: companyId,
  });

  if (!employee) {
    res.status(404);
    throw new Error('Employee not found');
  }

  const allowedFields = [
    'name',
    'email',
    'phone',
    'designation',
  ];

  allowedFields.forEach((field) => {
    if (req.body[field] !== undefined) {
      employee[field] = req.body[field];
    }
  });

  await employee.save();

  sendSuccess(res, 200, 'Employee updated successfully', {
    employee,
  });
});

// PATCH /api/company/employees/:id/status
const toggleEmployeeStatus = asyncHandler(async (req, res) => {
  const companyId = req.companyId || req.user._id;

  const employee = await Employee.findOne({
    _id: req.params.id,
    company: companyId,
  });

  if (!employee) {
    res.status(404);
    throw new Error('Employee not found');
  }

  employee.isActive =
    req.body.isActive !== undefined
      ? !!req.body.isActive
      : !employee.isActive;

  await employee.save();

  await EmployeeQRCode.updateMany(
    {
      employeeId: employee._id,
      companyId,
    },
    {
      isActive: employee.isActive,
    }
  );

  sendSuccess(
    res,
    200,
    `Employee ${employee.isActive ? 'activated' : 'deactivated'} successfully`,
    { employee }
  );
});

// DELETE /api/company/employees/:id
const deleteEmployee = asyncHandler(async (req, res) => {
  const companyId = req.companyId || req.user._id;

  const employee = await Employee.findOne({
    _id: req.params.id,
    company: companyId,
  });

  if (!employee) {
    res.status(404);
    throw new Error('Employee not found');
  }

  const reviewCount = await ReviewHistory.countDocuments({
    employeeId: employee._id,
    companyId,
  });

  if (reviewCount > 0) {
    res.status(400);
    throw new Error(
      'Cannot delete an employee with existing review history. Deactivate instead.'
    );
  }

  await EmployeeQRCode.deleteMany({
    employeeId: employee._id,
    companyId,
  });

  await employee.deleteOne();

  sendSuccess(res, 200, 'Employee deleted successfully');
});

// PUT /api/company/employees/:id/reset-password
// Resets an employee's login password (and backfills a loginId for
// employees created before employee login existed).
const resetEmployeeLogin = asyncHandler(async (req, res) => {
  const companyId = req.companyId || req.user._id;

  const employee = await Employee.findOne({
    _id: req.params.id,
    company: companyId,
  });

  if (!employee) {
    res.status(404);
    throw new Error('Employee not found');
  }

  if (!employee.loginId) {
    employee.loginId = await generateUniqueEmployeeLoginId(
      Employee,
      employee.name
    );
  }

  const generatedPassword = generatePassword(8);
  employee.password = generatedPassword;
  employee.mustChangePassword = true;

  await employee.save();

  sendSuccess(
    res,
    200,
    'Employee login credentials reset successfully',
    {
      loginId: employee.loginId,
      generatedPassword,
    }
  );
});

// GET /api/company/employees/:id/qrcode
const getEmployeeQrCode = asyncHandler(async (req, res) => {
  const companyId = req.companyId || req.user._id;

  const employee = await Employee.findOne({
    _id: req.params.id,
    company: companyId,
  });

  if (!employee) {
    res.status(404);
    throw new Error('Employee not found');
  }

  const qrCode = await EmployeeQRCode.findOne({
    employeeId: employee._id,
    companyId,
  }).sort({ createdAt: -1 });

  if (!qrCode) {
    res.status(404);
    throw new Error('QR code not found for this employee');
  }

  const qrCodeImage = await qrService.generateQrDataUrl(
    qrCode.reviewUrl
  );

  sendSuccess(res, 200, 'QR code fetched successfully', {
    qrCode: {
      id: qrCode._id,
      qrToken: qrCode.qrToken,
      reviewUrl: qrCode.reviewUrl,
      qrCodeImage,
      isActive: qrCode.isActive,
    },
  });
});

// POST /api/company/employees/:id/qrcode/regenerate
const regenerateEmployeeQrCode = asyncHandler(async (req, res) => {
  const companyId = req.companyId || req.user._id;

  const employee = await Employee.findOne({
    _id: req.params.id,
    company: companyId,
  });

  if (!employee) {
    res.status(404);
    throw new Error('Employee not found');
  }

  await EmployeeQRCode.updateMany(
    {
      employeeId: employee._id,
      companyId,
    },
    {
      isActive: false,
    }
  );

  const qrToken = await qrService.generateUniqueQrCode(EmployeeQRCode);
  const reviewUrl = qrService.buildReviewUrl(qrToken);
  const qrCodeImage = await qrService.generateQrDataUrl(reviewUrl);

  const employeeQRCode = await EmployeeQRCode.create({
    employeeId: employee._id,
    companyId,
    qrToken,
    reviewUrl,
    isActive: true,
  });

  employee.qrCode = qrToken;
  employee.qrCodeImage = qrCodeImage;
  await employee.save();

  sendSuccess(
    res,
    200,
    'QR code regenerated successfully. The previous QR code is now invalid.',
    {
      qrCode: {
        id: employeeQRCode._id,
        qrToken: employeeQRCode.qrToken,
        reviewUrl: employeeQRCode.reviewUrl,
        qrCodeImage,
        isActive: employeeQRCode.isActive,
      },
    }
  );
});

module.exports = {
  createEmployee,
  getEmployees,
  getEmployeeById,
  updateEmployee,
  toggleEmployeeStatus,
  deleteEmployee,
  resetEmployeeLogin,
  getEmployeeQrCode,
  regenerateEmployeeQrCode,
};