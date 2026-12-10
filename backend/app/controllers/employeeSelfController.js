const asyncHandler = require('../utils/asyncHandler');
const Employee = require('../models/Employee');
const Company = require('../models/Company');
const EmployeeQRCode = require('../models/EmployeeQRCode');
const ReviewHistory = require('../models/ReviewHistory');
const qrService = require('../services/qrService');
const { sendSuccess } = require('../utils/apiResponse');

// @route   GET /api/employee/dashboard
// @access  Private (employee)
// One call for the whole employee dashboard: who they are, their own
// review count, their own QR scan count, and their QR code.
const getMyDashboard = asyncHandler(async (req, res) => {
  const employeeId = req.employeeId;
  const companyId = req.companyId;

  const [employee, company, reviewCount, qrCode] = await Promise.all([
    Employee.findById(employeeId),
    Company.findById(companyId).select('name logoUrl'),
    ReviewHistory.countDocuments({ employeeId, companyId }),
    EmployeeQRCode.findOne({ employeeId, companyId }).sort({ createdAt: -1 }),
  ]);

  if (!employee) {
    res.status(404);
    throw new Error('Employee not found');
  }

  sendSuccess(res, 200, 'Dashboard loaded successfully', {
    employee,
    company,
    stats: {
      reviewCount,
      scanCount: employee.scanCount || 0,
      lastScannedAt: employee.lastScannedAt || null,
    },
    qrCode: qrCode
      ? {
          id: qrCode._id,
          qrToken: qrCode.qrToken,
          reviewUrl: qrCode.reviewUrl,
          isActive: qrCode.isActive,
        }
      : null,
  });
});

// @route   GET /api/employee/profile
// @access  Private (employee)
const getMyProfile = asyncHandler(async (req, res) => {
  const [employee, company] = await Promise.all([
    Employee.findById(req.employeeId),
    Company.findById(req.companyId).select('name logoUrl'),
  ]);

  sendSuccess(res, 200, 'Profile fetched successfully', {
    employee,
    company,
  });
});

// @route   GET /api/employee/qrcode
// @access  Private (employee)
const getMyQrCode = asyncHandler(async (req, res) => {
  const qrCode = await EmployeeQRCode.findOne({
    employeeId: req.employeeId,
    companyId: req.companyId,
  }).sort({ createdAt: -1 });

  if (!qrCode) {
    res.status(404);
    throw new Error('QR code not found for this employee');
  }

  const qrCodeImage = await qrService.generateQrDataUrl(qrCode.reviewUrl);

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

// @route   GET /api/employee/activity
// @access  Private (employee)
const getMyActivity = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20 } = req.query;
  const employeeId = req.employeeId;
  const companyId = req.companyId;

  const pageNum = Math.max(parseInt(page, 10) || 1, 1);
  const limitNum = Math.min(Math.max(parseInt(limit, 10) || 20, 1), 100);

  const query = { employeeId, companyId };

  const [history, total] = await Promise.all([
    ReviewHistory.find(query)
      .populate('suggestionId', 'rating text')
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum),
    ReviewHistory.countDocuments(query),
  ]);

  sendSuccess(res, 200, 'Activity fetched successfully', {
    history,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      pages: Math.ceil(total / limitNum) || 1,
    },
  });
});

module.exports = {
  getMyDashboard,
  getMyProfile,
  getMyQrCode,
  getMyActivity,
};
