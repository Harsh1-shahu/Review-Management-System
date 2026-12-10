const asyncHandler = require('../utils/asyncHandler');
const Company = require('../models/Company');
const Employee = require('../models/Employee');
const Review = require('../models/Review');
const { sendSuccess } = require('../utils/apiResponse');
const { buildLogoUrl } = require('../middleware/uploadMiddleware');

// @route   GET /api/company/dashboard
// @access  Private (company)
const getCompanyDashboard = asyncHandler(async (req, res) => {
  const companyId = req.user._id;

  const company = await Company.findById(companyId).select('-password');

  if (!company) {
    return res.status(404).json({
      success: false,
      message: 'Company not found'
    });
  }

  const [
    totalEmployees,
    activeEmployees,
    inactiveEmployees,
    scanStats,
    reviewStats
  ] = await Promise.all([
    Employee.countDocuments({ company: companyId }),
    Employee.countDocuments({ company: companyId, isActive: true }),
    Employee.countDocuments({ company: companyId, isActive: false }),

    Employee.aggregate([
      { $match: { company: companyId } },
      {
        $group: {
          _id: null,
          totalScans: { $sum: '$scanCount' }
        }
      }
    ]),

    Review.aggregate([
      { $match: { company: companyId } },
      {
        $facet: {
          summary: [
            {
              $group: {
                _id: null,
                totalReviews: { $sum: 1 },
                averageRating: { $avg: '$rating' }
              }
            }
          ],
          ratingDistribution: [
            {
              $group: {
                _id: '$rating',
                count: { $sum: 1 }
              }
            }
          ]
        }
      }
    ])
  ]);

  const totalScans = scanStats[0]?.totalScans || 0;

  const reviewSummary = reviewStats[0]?.summary[0] || {};

  const totalReviews = reviewSummary.totalReviews || 0;

  const averageRating = reviewSummary.averageRating
    ? Number(reviewSummary.averageRating.toFixed(2))
    : 0;

  const ratingDistribution = {
    5: 0,
    4: 0,
    3: 0,
    2: 0,
    1: 0
  };

  (reviewStats[0]?.ratingDistribution || []).forEach((item) => {
    ratingDistribution[item._id] = item.count;
  });

  const stats = {
    totalEmployees,
    activeEmployees,
    inactiveEmployees,
    totalScans,
    totalReviews,
    averageRating,
    ratingDistribution
  };

  sendSuccess(res, 200, 'Dashboard loaded successfully', {
    company,
    stats
  });
});

const getCompanyProfile = asyncHandler(async (req, res) => {
  const company = await Company.findById(req.user._id).select('-password');

  if (!company) {
    return res.status(404).json({
      success: false,
      message: 'Company not found'
    });
  }

  sendSuccess(res, 200, 'Profile loaded successfully', { company });
});

// @route   PUT /api/company/profile
// @access  Private (company)
const updateCompanyProfile = asyncHandler(async (req, res) => {
  const allowedFields = [
    'name',
    'phone',
    'address',
    'googleReviewUrl',
    'logoUrl',
    'ownerDetails'
  ];

  const company = await Company.findById(req.user._id);

  if (!company) {
    return res.status(404).json({
      success: false,
      message: 'Company not found'
    });
  }

  allowedFields.forEach((field) => {
    if (req.body[field] !== undefined) {
      company[field] = req.body[field];
    }
  });

  if (req.file) {
    company.logoUrl = buildLogoUrl(req);
  }

  await company.save();

  const updatedCompany = await Company.findById(req.user._id).select('-password');

  sendSuccess(res, 200, 'Profile updated successfully', {
    company: updatedCompany
  });
});

module.exports = {
  getCompanyDashboard,
  updateCompanyProfile,
  getCompanyProfile
};