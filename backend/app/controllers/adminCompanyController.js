const asyncHandler = require('../utils/asyncHandler');

const Company = require('../models/Company');
const Employee = require('../models/Employee');
const EmployeeQRCode = require('../models/EmployeeQRCode');
const Suggestion = require('../models/Suggestion');
const ReviewSession = require('../models/ReviewSession');
const ReviewHistory = require('../models/ReviewHistory');

const generatePassword = require('../utils/generatePassword');
const {
  buildDefaultSuggestionDocs,
} = require('../utils/defaultSuggestions');

const { sendSuccess } = require('../utils/apiResponse');
const { buildLogoUrl } = require('../middleware/uploadMiddleware');

// @route   POST /api/admin/companies
// @access  Private (admin)
const createCompany = asyncHandler(async (req, res) => {
  const {
    name,
    companyCode,
    businessType,
    category,
    email,
    phone,
    address,
    website,
    logoUrl,
    googleReviewUrl,
    ownerName,
    ownerEmail,
    ownerPhone,
    loginId,
    password,
  } = req.body;

  const normalizedEmail =
    email?.toLowerCase().trim();

  const normalizedLoginId =
    loginId?.toLowerCase().trim();

  const normalizedCompanyCode =
    companyCode?.toUpperCase().trim();

  if (
    !name ||
    !normalizedEmail ||
    !normalizedCompanyCode
  ) {
    res.status(400);
    throw new Error(
      'Company name, email and company code are required'
    );
  }

  if (!normalizedLoginId) {
    res.status(400);
    throw new Error(
      'Company login ID is required'
    );
  }

  const existingEmail =
    await Company.findOne({
      email: normalizedEmail,
    });

  if (existingEmail) {
    res.status(409);
    throw new Error(
      'A company with this email already exists'
    );
  }

  const existingCompanyCode =
    await Company.findOne({
      companyCode: normalizedCompanyCode,
    });

  if (existingCompanyCode) {
    res.status(409);
    throw new Error(
      'This company code is already in use'
    );
  }

  const existingLoginId =
    await Company.findOne({
      loginId: normalizedLoginId,
    });

  if (existingLoginId) {
    res.status(409);
    throw new Error(
      'This company login ID is already in use'
    );
  }

  let plainPassword = password;
  let generated = false;

  if (!plainPassword) {
    plainPassword = generatePassword(10);
    generated = true;
  }

  const company = await Company.create({
    name,
    companyCode: normalizedCompanyCode,
    businessType,
    category,
    email: normalizedEmail,
    phone,
    address,
    website,
    logoUrl: req.file ? buildLogoUrl(req) : logoUrl,
    googleReviewUrl,
    ownerName,
    ownerEmail:
      ownerEmail?.toLowerCase().trim(),
    ownerPhone,
    loginId: normalizedLoginId,
    password: plainPassword,
    createdBy: req.user._id,
    mustChangePassword: generated,
  });

  await Suggestion.insertMany(
    buildDefaultSuggestionDocs(company._id)
  );

  sendSuccess(
    res,
    201,
    'Company created successfully',
    {
      company,
      ...(generated && {
        generatedPassword: plainPassword,
      }),
    }
  );
});

// @route   GET /api/admin/companies
// @access  Private (admin)
const getCompanies = asyncHandler(async (req, res) => {
  const {
    search,
    isActive,
    page = 1,
    limit = 20,
  } = req.query;

  const query = {};

  if (search) {
    query.$or = [
      {
        name: {
          $regex: search,
          $options: 'i',
        },
      },
      {
        email: {
          $regex: search,
          $options: 'i',
        },
      },
      {
        companyCode: {
          $regex: search,
          $options: 'i',
        },
      },
      {
        loginId: {
          $regex: search,
          $options: 'i',
        },
      },
    ];
  }

  if (isActive !== undefined) {
    query.isActive =
      isActive === 'true';
  }

  const pageNum = Math.max(
    parseInt(page, 10) || 1,
    1
  );

  const limitNum = Math.min(
    Math.max(
      parseInt(limit, 10) || 20,
      1
    ),
    100
  );

  const [companies, total] =
    await Promise.all([
      Company.find(query)
        .sort({
          createdAt: -1,
        })
        .skip(
          (pageNum - 1) * limitNum
        )
        .limit(limitNum),

      Company.countDocuments(query),
    ]);

  const companyIds =
    companies.map(
      (company) => company._id
    );

  const counts =
    await Employee.aggregate([
      {
        $match: {
          company: {
            $in: companyIds,
          },
        },
      },
      {
        $group: {
          _id: '$company',
          count: {
            $sum: 1,
          },
        },
      },
    ]);

  const countMap =
    counts.reduce(
      (acc, item) => {
        acc[
          item._id.toString()
        ] = item.count;

        return acc;
      },
      {}
    );

  const result =
    companies.map((company) => {
      const obj = company.toJSON();

      obj.employeeCount =
        countMap[
          company._id.toString()
        ] || 0;

      return obj;
    });

  sendSuccess(
    res,
    200,
    'Companies fetched successfully',
    {
      companies: result,

      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        pages:
          Math.ceil(
            total / limitNum
          ) || 1,
      },
    }
  );
});

// @route   GET /api/admin/companies/:id
// @access  Private (admin)
const getCompanyById = asyncHandler(
  async (req, res) => {
    const company =
      await Company.findById(
        req.params.id
      );

    if (!company) {
      res.status(404);
      throw new Error(
        'Company not found'
      );
    }

    const [
      employeeCount,
      reviewCount,
      sessionCount,
    ] = await Promise.all([
      Employee.countDocuments({
        company: company._id,
      }),

      ReviewHistory.countDocuments({
        companyId: company._id,
      }),

      ReviewSession.countDocuments({
        companyId: company._id,
      }),
    ]);

    sendSuccess(
      res,
      200,
      'Company fetched successfully',
      {
        company,

        stats: {
          employeeCount,
          reviewCount,
          sessionCount,
        },
      }
    );
  }
);

// @route   PUT /api/admin/companies/:id
// @access  Private (admin)
const updateCompany = asyncHandler(
  async (req, res) => {
    const allowedFields = [
      'name',
      'businessType',
      'category',
      'phone',
      'address',
      'website',
      'googleReviewUrl',
      'logoUrl',
      'email',
      'ownerName',
      'ownerEmail',
      'ownerPhone',
    ];

    const company =
      await Company.findById(
        req.params.id
      );

    if (!company) {
      res.status(404);
      throw new Error(
        'Company not found'
      );
    }

    if (
      req.body.email &&
      req.body.email
        .toLowerCase()
        .trim() !== company.email
    ) {
      const emailTaken =
        await Company.findOne({
          email: req.body.email
            .toLowerCase()
            .trim(),

          _id: {
            $ne: company._id,
          },
        });

      if (emailTaken) {
        res.status(409);
        throw new Error(
          'Another company already uses this email'
        );
      }
    }

    if (
      req.body.companyCode &&
      req.body.companyCode
        .toUpperCase()
        .trim() !==
        company.companyCode
    ) {
      const codeTaken =
        await Company.findOne({
          companyCode:
            req.body.companyCode
              .toUpperCase()
              .trim(),

          _id: {
            $ne: company._id,
          },
        });

      if (codeTaken) {
        res.status(409);
        throw new Error(
          'Another company already uses this company code'
        );
      }

      company.companyCode =
        req.body.companyCode
          .toUpperCase()
          .trim();
    }

    if (
      req.body.loginId &&
      req.body.loginId
        .toLowerCase()
        .trim() !==
        company.loginId
    ) {
      const loginIdTaken =
        await Company.findOne({
          loginId:
            req.body.loginId
              .toLowerCase()
              .trim(),

          _id: {
            $ne: company._id,
          },
        });

      if (loginIdTaken) {
        res.status(409);
        throw new Error(
          'Another company already uses this login ID'
        );
      }

      company.loginId =
        req.body.loginId
          .toLowerCase()
          .trim();
    }

    allowedFields.forEach(
      (field) => {
        if (
          req.body[field] !==
          undefined
        ) {
          if (
            field === 'email' ||
            field === 'ownerEmail'
          ) {
            company[field] =
              req.body[field]
                .toLowerCase()
                .trim();
          } else {
            company[field] =
              req.body[field];
          }
        }
      }
    );

    if (req.file) {
      company.logoUrl = buildLogoUrl(req);
    }

    await company.save();

    sendSuccess(
      res,
      200,
      'Company updated successfully',
      {
        company,
      }
    );
  }
);

// @route   PUT /api/admin/companies/:id/reset-password
// @access  Private (admin)
const resetCompanyPassword =
  asyncHandler(async (req, res) => {
    const company =
      await Company.findById(
        req.params.id
      );

    if (!company) {
      res.status(404);
      throw new Error(
        'Company not found'
      );
    }

    const newPassword =
      generatePassword(10);

    company.password =
      newPassword;

    company.mustChangePassword =
      true;

    await company.save();

    sendSuccess(
      res,
      200,
      'Company password reset successfully',
      {
        generatedPassword:
          newPassword,
      }
    );
  });

// @route   PATCH /api/admin/companies/:id/status
// @access  Private (admin)
const toggleCompanyStatus =
  asyncHandler(async (req, res) => {
    const company =
      await Company.findById(
        req.params.id
      );

    if (!company) {
      res.status(404);
      throw new Error(
        'Company not found'
      );
    }

    company.isActive =
      req.body.isActive !==
      undefined
        ? !!req.body.isActive
        : !company.isActive;

    await company.save();

    sendSuccess(
      res,
      200,
      `Company ${
        company.isActive
          ? 'activated'
          : 'deactivated'
      } successfully`,
      {
        company,
      }
    );
  });

// @route   DELETE /api/admin/companies/:id
// @access  Private (admin)
const deleteCompany = asyncHandler(
  async (req, res) => {
    const company =
      await Company.findById(
        req.params.id
      );

    if (!company) {
      res.status(404);
      throw new Error(
        'Company not found'
      );
    }

    const employeeCount =
      await Employee.countDocuments({
        company: company._id,
      });

    const [
      reviewHistoryCount,
      reviewSessionCount,
      qrCodeCount,
      suggestionCount,
    ] = await Promise.all([
      ReviewHistory.countDocuments({
        companyId: company._id,
      }),

      ReviewSession.countDocuments({
        companyId: company._id,
      }),

      EmployeeQRCode.countDocuments({
        companyId: company._id,
      }),

      Suggestion.countDocuments({
        company: company._id,
      }),
    ]);

    await Promise.all([
      ReviewHistory.deleteMany({
        companyId: company._id,
      }),

      ReviewSession.deleteMany({
        companyId: company._id,
      }),

      EmployeeQRCode.deleteMany({
        companyId: company._id,
      }),

      Suggestion.deleteMany({
        company: company._id,
      }),

      Employee.deleteMany({
        company: company._id,
      }),
    ]);

    await company.deleteOne();

    sendSuccess(
      res,
      200,
      'Company and all related data deleted successfully',
      {
        deleted: {
          employees:
            employeeCount,

          reviewHistory:
            reviewHistoryCount,

          reviewSessions:
            reviewSessionCount,

          qrCodes:
            qrCodeCount,

          suggestions:
            suggestionCount,
        },
      }
    );
  }
);

// @route   GET /api/admin/companies/:id/employees
// @access  Private (admin)
const getCompanyEmployees =
  asyncHandler(async (req, res) => {
    const company =
      await Company.findById(
        req.params.id
      );

    if (!company) {
      res.status(404);
      throw new Error(
        'Company not found'
      );
    }

    const employees =
      await Employee.find({
        company: company._id,
      }).sort({
        createdAt: -1,
      });

    sendSuccess(
      res,
      200,
      'Employees fetched successfully',
      {
        employees,
      }
    );
  });

// @route   GET /api/admin/dashboard/stats
// @access  Private (admin)
const getAdminDashboardStats =
  asyncHandler(async (req, res) => {
    const [
      totalCompanies,
      activeCompanies,
      totalEmployees,
      totalReviews,
      totalSessions,
      ratingAgg,
    ] = await Promise.all([
      Company.countDocuments(),

      Company.countDocuments({
        isActive: true,
      }),

      Employee.countDocuments(),

      ReviewHistory.countDocuments(),

      ReviewSession.countDocuments(),

      ReviewHistory.aggregate([
        {
          $group: {
            _id: null,
            avgRating: {
              $avg: '$rating',
            },
          },
        },
      ]),
    ]);

    sendSuccess(
      res,
      200,
      'Dashboard stats fetched successfully',
      {
        totalCompanies,

        activeCompanies,

        inactiveCompanies:
          totalCompanies -
          activeCompanies,

        totalEmployees,

        totalReviews,

        totalSessions,

        averageRating:
          ratingAgg[0]
            ? Number(
                ratingAgg[0].avgRating.toFixed(
                  2
                )
              )
            : 0,
      }
    );
  });

module.exports = {
  createCompany,
  getCompanies,
  getCompanyById,
  updateCompany,
  resetCompanyPassword,
  toggleCompanyStatus,
  deleteCompany,
  getCompanyEmployees,
  getAdminDashboardStats,
};