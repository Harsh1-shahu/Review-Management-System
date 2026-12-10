const crypto = require('crypto');

const asyncHandler = require('../utils/asyncHandler');

const Employee = require('../models/Employee');
const EmployeeQRCode = require('../models/EmployeeQRCode');
const Suggestion = require('../models/Suggestion');
const ReviewSession = require('../models/ReviewSession');
const ReviewHistory = require('../models/ReviewHistory');

const qrService = require('../services/qrService');

const { sendSuccess } = require('../utils/apiResponse');

// GET /api/public/review/:qrToken
// Customer scans employee QR
const getEmployeeForReview = asyncHandler(
  async (req, res) => {
    const qrCode = await EmployeeQRCode.findOne({
      qrToken: req.params.qrToken,
      isActive: true,
    })
      .populate(
        'employeeId',
        'name designation isActive'
      )
      .populate(
        'companyId',
        'name googleReviewUrl isActive logoUrl'
      );

    if (
      !qrCode ||
      !qrCode.employeeId ||
      !qrCode.companyId ||
      !qrCode.employeeId.isActive ||
      !qrCode.companyId.isActive
    ) {
      res.status(404);
      throw new Error(
        'Invalid or inactive QR code'
      );
    }

    const employee = qrCode.employeeId;
    const company = qrCode.companyId;

    await Employee.findByIdAndUpdate(employee._id, {
      $inc: {
        scanCount: 1,
      },
      lastScannedAt: new Date(),
    });

    sendSuccess(
      res,
      200,
      'Employee fetched successfully',
      {
        employee: {
          id: employee._id,
          name: employee.name,
          designation: employee.designation,
        },

        company: {
          id: company._id,
          name: company.name,
          logoUrl: company.logoUrl || null,
          googleReviewUrl:
            company.googleReviewUrl || null,
        },

        qr: {
          id: qrCode._id,
          qrToken: qrCode.qrToken,
        },
      }
    );
  }
);

// GET /api/public/review/:qrToken/suggestions/:rating
const getSuggestionsByRating = asyncHandler(
  async (req, res) => {
    const rating = Number(req.params.rating);

    if (
      !Number.isInteger(rating) ||
      rating < 1 ||
      rating > 5
    ) {
      res.status(400);
      throw new Error(
        'Rating must be an integer between 1 and 5'
      );
    }

    const qrCode = await EmployeeQRCode.findOne({
      qrToken: req.params.qrToken,
      isActive: true,
    });

    if (!qrCode) {
      res.status(404);
      throw new Error(
        'Invalid or inactive QR code'
      );
    }

    const employee = await Employee.findOne({
      _id: qrCode.employeeId,
      isActive: true,
    });

    if (!employee) {
      res.status(404);
      throw new Error(
        'Employee not found or inactive'
      );
    }

    const company = await require(
      '../models/Company'
    ).findOne({
      _id: qrCode.companyId,
      isActive: true,
    });

    if (!company) {
      res.status(404);
      throw new Error(
        'Company not found or inactive'
      );
    }

    const suggestions = await Suggestion.find({
      company: company._id,
      rating,
      isActive: true,
    }).sort({
      createdAt: 1,
    });

    const formatted = suggestions.map(
      (suggestion) => ({
        id: suggestion._id,
        text: suggestion.text.replace(
          /{{\s*\*?employeeName\s*\*?}}/gi,
          employee.name
        ),
      })
    );

    sendSuccess(
      res,
      200,
      'Suggestions fetched successfully',
      {
        rating,
        suggestions: formatted,
      }
    );
  }
);

// POST /api/public/review/:qrToken/session
const startReviewSession = asyncHandler(
  async (req, res) => {
    const qrCode = await EmployeeQRCode.findOne({
      qrToken: req.params.qrToken,
      isActive: true,
    });

    if (!qrCode) {
      res.status(404);
      throw new Error(
        'Invalid or inactive QR code'
      );
    }

    const employee = await Employee.findOne({
      _id: qrCode.employeeId,
      isActive: true,
    });

    if (!employee) {
      res.status(404);
      throw new Error(
        'Employee not found or inactive'
      );
    }

    const company = await require(
      '../models/Company'
    ).findOne({
      _id: qrCode.companyId,
      isActive: true,
    });

    if (!company) {
      res.status(404);
      throw new Error(
        'Company not found or inactive'
      );
    }

    if (!company.googleReviewUrl) {
      res.status(400);
      throw new Error(
        'This company has not configured a Google Review URL yet'
      );
    }

    const sessionToken = crypto
      .randomBytes(32)
      .toString('hex');

    const session =
      await ReviewSession.create({
        companyId: company._id,
        employeeId: employee._id,
        qrCodeId: qrCode._id,
        sessionToken,
      });

    sendSuccess(
      res,
      201,
      'Review session started successfully',
      {
        sessionToken: session.sessionToken,
        employee: {
          id: employee._id,
          name: employee.name,
          designation: employee.designation,
        },
        company: {
          id: company._id,
          name: company.name,
          logoUrl: company.logoUrl || null,
          googleReviewUrl:
            company.googleReviewUrl,
        },
      }
    );
  }
);

// POST /api/public/review/session/:sessionToken/rating
const selectReviewRating = asyncHandler(
  async (req, res) => {
    const rating = Number(req.body.rating);

    if (
      !Number.isInteger(rating) ||
      rating < 1 ||
      rating > 5
    ) {
      res.status(400);
      throw new Error(
        'Rating must be an integer between 1 and 5'
      );
    }

    const session =
      await ReviewSession.findOne({
        sessionToken:
          req.params.sessionToken,
      });

    if (!session) {
      res.status(404);
      throw new Error(
        'Review session not found'
      );
    }

    session.selectedRating = rating;
    session.selectedSuggestionId = null;
    session.suggestionSelectedAt = null;

    await session.save();

    const suggestions =
      await Suggestion.find({
        company: session.companyId,
        rating,
        isActive: true,
      }).sort({
        createdAt: 1,
      });

    const employee = await Employee.findById(
      session.employeeId
    ).select('name');

    const formatted = suggestions.map(
      (suggestion) => ({
        id: suggestion._id,
        text: suggestion.text.replace(
          /{{\s*\*?employeeName\s*\*?}}/gi,
          employee?.name || ''
        ),
      })
    );

    sendSuccess(
      res,
      200,
      'Rating selected successfully',
      {
        rating,
        suggestions: formatted,
      }
    );
  }
);

// POST /api/public/review/session/:sessionToken/suggestion
const selectReviewSuggestion =
  asyncHandler(async (req, res) => {
    const session =
      await ReviewSession.findOne({
        sessionToken:
          req.params.sessionToken,
      });

    if (!session) {
      res.status(404);
      throw new Error(
        'Review session not found'
      );
    }

    if (!session.selectedRating) {
      res.status(400);
      throw new Error(
        'Please select a rating first'
      );
    }

    const suggestion =
      await Suggestion.findOne({
        _id: req.body.suggestionId,
        company: session.companyId,
        rating: session.selectedRating,
        isActive: true,
      });

    if (!suggestion) {
      res.status(404);
      throw new Error(
        'Selected suggestion was not found'
      );
    }

    session.selectedSuggestionId =
      suggestion._id;

    session.suggestionSelectedAt =
      new Date();

    await session.save();

    const employee = await Employee.findById(
      session.employeeId
    ).select('name');

    const reviewText =
      suggestion.text.replace(
        /{{\s*\*?employeeName\s*\*?}}/gi,
        employee?.name || ''
      );

    sendSuccess(
      res,
      200,
      'Suggestion selected successfully',
      {
        suggestion: {
          id: suggestion._id,
          rating: suggestion.rating,
          text: reviewText,
        },
      }
    );
  });

// POST /api/public/review/session/:sessionToken/copied
const markReviewCopied = asyncHandler(
  async (req, res) => {
    const session =
      await ReviewSession.findOne({
        sessionToken:
          req.params.sessionToken,
      });

    if (!session) {
      res.status(404);
      throw new Error(
        'Review session not found'
      );
    }

    if (!session.selectedSuggestionId) {
      res.status(400);
      throw new Error(
        'Please select a review suggestion first'
      );
    }

    session.copiedAt = new Date();

    await session.save();

    sendSuccess(
      res,
      200,
      'Review copy action recorded successfully'
    );
  }
);

// POST /api/public/review/session/:sessionToken/google-redirect
const markGoogleRedirected =
  asyncHandler(async (req, res) => {
    const session =
      await ReviewSession.findOne({
        sessionToken:
          req.params.sessionToken,
      });

    if (!session) {
      res.status(404);
      throw new Error(
        'Review session not found'
      );
    }

    const company = await require(
      '../models/Company'
    ).findById(session.companyId).select(
      'googleReviewUrl'
    );

    if (!company?.googleReviewUrl) {
      res.status(400);
      throw new Error(
        'Google Review URL is not configured'
      );
    }

    session.googleRedirectedAt =
      new Date();

    await session.save();

    sendSuccess(
      res,
      200,
      'Google redirect recorded successfully',
      {
        redirectUrl:
          company.googleReviewUrl,
      }
    );
  });

// POST /api/public/review/session/:sessionToken/complete
const completeReviewSession =
  asyncHandler(async (req, res) => {
    const session =
      await ReviewSession.findOne({
        sessionToken:
          req.params.sessionToken,
      });

    if (!session) {
      res.status(404);
      throw new Error(
        'Review session not found'
      );
    }

    if (
      !session.selectedRating ||
      !session.selectedSuggestionId
    ) {
      res.status(400);
      throw new Error(
        'Rating and suggestion must be selected first'
      );
    }

    if (!session.googleRedirectedAt) {
      res.status(400);
      throw new Error(
        'Google redirect has not been recorded'
      );
    }

    if (!session.completedAt) {
      const suggestion =
        await Suggestion.findOne({
          _id: session.selectedSuggestionId,
          company: session.companyId,
        });

      if (!suggestion) {
        res.status(404);
        throw new Error(
          'Selected suggestion was not found'
        );
      }

      const employee = await Employee.findById(
        session.employeeId
      ).select('name');

      const suggestionText =
        suggestion.text.replace(
          /{{\s*\*?employeeName\s*\*?}}/gi,
          employee?.name || ''
        );

      await ReviewHistory.create({
        companyId: session.companyId,
        employeeId: session.employeeId,
        qrCodeId: session.qrCodeId,
        reviewSessionId: session._id,
        rating: session.selectedRating,
        suggestionId: suggestion._id,
        suggestionText,
        googleRedirected: true,
      });

      session.completedAt = new Date();

      await session.save();
    }

    sendSuccess(
      res,
      200,
      'Review session completed successfully'
    );
  });

// GET /api/public/qrcode/:qrToken
const getQrImage = asyncHandler(
  async (req, res) => {
    const qrCode =
      await EmployeeQRCode.findOne({
        qrToken: req.params.qrToken,
        isActive: true,
      });

    if (!qrCode) {
      res.status(404);
      throw new Error(
        'QR code not found'
      );
    }

    const buffer =
      await qrService.generateQrPngBuffer(
        qrCode.reviewUrl
      );

    res.set(
      'Content-Type',
      'image/png'
    );

    res.send(buffer);
  }
);

module.exports = {
  getEmployeeForReview,
  getSuggestionsByRating,
  startReviewSession,
  selectReviewRating,
  selectReviewSuggestion,
  markReviewCopied,
  markGoogleRedirected,
  completeReviewSession,
  getQrImage,
};