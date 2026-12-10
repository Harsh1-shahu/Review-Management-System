const asyncHandler = require('../utils/asyncHandler');

const ReviewHistory = require('../models/ReviewHistory');
const ReviewSession = require('../models/ReviewSession');

const { sendSuccess } = require('../utils/apiResponse');

// GET /api/company/review-history
// Private (company)
const getCompanyReviewHistory = asyncHandler(async (req, res) => {
  const {
    employeeId,
    rating,
    from,
    to,
    page = 1,
    limit = 20,
  } = req.query;

  const companyId = req.companyId || req.user._id;

  const query = {
    companyId,
  };

  if (employeeId) {
    query.employeeId = employeeId;
  }

  if (rating !== undefined) {
    query.rating = Number(rating);
  }

  if (from || to) {
    query.createdAt = {};

    if (from) {
      query.createdAt.$gte = new Date(from);
    }

    if (to) {
      query.createdAt.$lte = new Date(to);
    }
  }

  const pageNum = Math.max(
    parseInt(page, 10) || 1,
    1
  );

  const limitNum = Math.min(
    Math.max(parseInt(limit, 10) || 20, 1),
    100
  );

  const [history, total] = await Promise.all([
    ReviewHistory.find(query)
      .populate('employeeId', 'name designation qrCode')
      .populate('suggestionId', 'rating text')
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum),

    ReviewHistory.countDocuments(query),
  ]);

  sendSuccess(
    res,
    200,
    'Review history fetched successfully',
    {
      history,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        pages:
          Math.ceil(total / limitNum) || 1,
      },
    }
  );
});

// GET /api/company/review-history/stats
// Private (company)
const getCompanyReviewStats = asyncHandler(
  async (req, res) => {
    const companyId =
      req.companyId || req.user._id;

    const [
      byRating,
      overall,
      topEmployees,
    ] = await Promise.all([
      ReviewHistory.aggregate([
        {
          $match: {
            companyId,
          },
        },
        {
          $group: {
            _id: '$rating',
            count: {
              $sum: 1,
            },
          },
        },
      ]),

      ReviewHistory.aggregate([
        {
          $match: {
            companyId,
          },
        },
        {
          $group: {
            _id: null,
            total: {
              $sum: 1,
            },
            avgRating: {
              $avg: '$rating',
            },
          },
        },
      ]),

      ReviewHistory.aggregate([
        {
          $match: {
            companyId,
          },
        },
        {
          $group: {
            _id: '$employeeId',
            count: {
              $sum: 1,
            },
            avgRating: {
              $avg: '$rating',
            },
          },
        },
        {
          $sort: {
            count: -1,
          },
        },
        {
          $limit: 5,
        },
        {
          $lookup: {
            from: 'employees',
            localField: '_id',
            foreignField: '_id',
            as: 'employee',
          },
        },
        {
          $unwind: '$employee',
        },
        {
          $project: {
            _id: 0,
            employeeId: '$_id',
            employeeName: '$employee.name',
            count: 1,
            avgRating: {
              $round: ['$avgRating', 2],
            },
          },
        },
      ]),
    ]);

    const ratingBreakdown = [1, 2, 3, 4, 5].map(
      (r) => {
        const found = byRating.find(
          (item) => item._id === r
        );

        return {
          rating: r,
          count: found ? found.count : 0,
        };
      }
    );

    sendSuccess(
      res,
      200,
      'Review stats fetched successfully',
      {
        totalReviews:
          overall[0]?.total || 0,

        averageRating: overall[0]
          ? Number(
              overall[0].avgRating.toFixed(2)
            )
          : 0,

        ratingBreakdown,

        topEmployees,
      }
    );
  }
);

// GET /api/company/review-history/employee/:id
// Private (company)
const getEmployeeReviewHistory =
  asyncHandler(async (req, res) => {
    const {
      page = 1,
      limit = 20,
    } = req.query;

    const companyId =
      req.companyId || req.user._id;

    const pageNum = Math.max(
      parseInt(page, 10) || 1,
      1
    );

    const limitNum = Math.min(
      Math.max(parseInt(limit, 10) || 20, 1),
      100
    );

    const query = {
      companyId,
      employeeId: req.params.id,
    };

    const [history, total] =
      await Promise.all([
        ReviewHistory.find(query)
          .populate(
            'suggestionId',
            'rating text'
          )
          .sort({ createdAt: -1 })
          .skip((pageNum - 1) * limitNum)
          .limit(limitNum),

        ReviewHistory.countDocuments(query),
      ]);

    sendSuccess(
      res,
      200,
      'Employee review history fetched successfully',
      {
        history,
        pagination: {
          total,
          page: pageNum,
          limit: limitNum,
          pages:
            Math.ceil(total / limitNum) || 1,
        },
      }
    );
  });

// GET /api/company/review-history/:id
// Private (company)
const getReviewHistoryById =
  asyncHandler(async (req, res) => {
    const companyId =
      req.companyId || req.user._id;

    const history =
      await ReviewHistory.findOne({
        _id: req.params.id,
        companyId,
      })
        .populate(
          'employeeId',
          'name email phone designation qrCode'
        )
        .populate(
          'suggestionId',
          'rating text'
        )
        .populate(
          'reviewSessionId',
          'selectedRating selectedSuggestionId startedAt suggestionSelectedAt copiedAt googleRedirectedAt completedAt'
        );

    if (!history) {
      res.status(404);
      throw new Error(
        'Review history not found'
      );
    }

    sendSuccess(
      res,
      200,
      'Review history fetched successfully',
      {
        history,
      }
    );
  });

// GET /api/company/review-sessions/stats
// Private (company)
const getCompanyReviewSessionStats =
  asyncHandler(async (req, res) => {
    const companyId =
      req.companyId || req.user._id;

    const [
      totalSessions,
      completedSessions,
      googleRedirectedSessions,
      suggestionSelectedSessions,
    ] = await Promise.all([
      ReviewSession.countDocuments({
        companyId,
      }),

      ReviewSession.countDocuments({
        companyId,
        completedAt: {
          $ne: null,
        },
      }),

      ReviewSession.countDocuments({
        companyId,
        googleRedirectedAt: {
          $ne: null,
        },
      }),

      ReviewSession.countDocuments({
        companyId,
        suggestionSelectedAt: {
          $ne: null,
        },
      }),
    ]);

    sendSuccess(
      res,
      200,
      'Review session stats fetched successfully',
      {
        totalSessions,
        completedSessions,
        googleRedirectedSessions,
        suggestionSelectedSessions,
      }
    );
  });

module.exports = {
  getCompanyReviewHistory,
  getCompanyReviewStats,
  getEmployeeReviewHistory,
  getReviewHistoryById,
  getCompanyReviewSessionStats,
};