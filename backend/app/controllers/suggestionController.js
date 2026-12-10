const asyncHandler = require('../utils/asyncHandler');

const Suggestion = require('../models/Suggestion');

const {
  buildDefaultSuggestionDocs,
} = require('../utils/defaultSuggestions');

const { sendSuccess } = require('../utils/apiResponse');

// POST /api/company/suggestions
const createSuggestion = asyncHandler(
  async (req, res) => {
    const {
      rating,
      text,
    } = req.body;

    const companyId =
      req.companyId || req.user._id;

    const suggestion =
      await Suggestion.create({
        company: companyId,
        rating,
        text,
      });

    sendSuccess(
      res,
      201,
      'Suggestion created successfully',
      {
        suggestion,
      }
    );
  }
);

// GET /api/company/suggestions
const getSuggestions = asyncHandler(
  async (req, res) => {
    const {
      rating,
      isActive,
    } = req.query;

    const companyId =
      req.companyId || req.user._id;

    const query = {
      company: companyId,
    };

    if (rating !== undefined) {
      const parsedRating = Number(rating);

      if (
        !Number.isInteger(parsedRating) ||
        parsedRating < 1 ||
        parsedRating > 5
      ) {
        res.status(400);
        throw new Error(
          'Rating must be an integer between 1 and 5'
        );
      }

      query.rating = parsedRating;
    }

    if (isActive !== undefined) {
      query.isActive =
        isActive === 'true';
    }

    const suggestions =
      await Suggestion.find(query)
        .sort({
          rating: 1,
          createdAt: -1,
        });

    sendSuccess(
      res,
      200,
      'Suggestions fetched successfully',
      {
        suggestions,
      }
    );
  }
);

// PUT /api/company/suggestions/:id
const updateSuggestion = asyncHandler(
  async (req, res) => {
    const companyId =
      req.companyId || req.user._id;

    const suggestion =
      await Suggestion.findOne({
        _id: req.params.id,
        company: companyId,
      });

    if (!suggestion) {
      res.status(404);
      throw new Error(
        'Suggestion not found'
      );
    }

    const allowedFields = [
      'rating',
      'text',
      'isActive',
    ];

    allowedFields.forEach((field) => {
      if (
        req.body[field] !== undefined
      ) {
        suggestion[field] =
          req.body[field];
      }
    });

    await suggestion.save();

    sendSuccess(
      res,
      200,
      'Suggestion updated successfully',
      {
        suggestion,
      }
    );
  }
);

// DELETE /api/company/suggestions/:id
const deleteSuggestion = asyncHandler(
  async (req, res) => {
    const companyId =
      req.companyId || req.user._id;

    const suggestion =
      await Suggestion.findOneAndDelete({
        _id: req.params.id,
        company: companyId,
      });

    if (!suggestion) {
      res.status(404);
      throw new Error(
        'Suggestion not found'
      );
    }

    sendSuccess(
      res,
      200,
      'Suggestion deleted successfully'
    );
  }
);

// POST /api/company/suggestions/seed-defaults
const seedDefaultSuggestions =
  asyncHandler(async (req, res) => {
    const companyId =
      req.companyId || req.user._id;

    const existingCount =
      await Suggestion.countDocuments({
        company: companyId,
      });

    if (
      existingCount > 0 &&
      req.query.force !== 'true'
    ) {
      res.status(409);
      throw new Error(
        'Suggestions already exist for this company. Pass ?force=true to overwrite with defaults.'
      );
    }

    if (req.query.force === 'true') {
      await Suggestion.deleteMany({
        company: companyId,
      });
    }

    const created =
      await Suggestion.insertMany(
        buildDefaultSuggestionDocs(
          companyId
        )
      );

    sendSuccess(
      res,
      201,
      'Default suggestions seeded successfully',
      {
        count: created.length,
        suggestions: created,
      }
    );
  });

module.exports = {
  createSuggestion,
  getSuggestions,
  updateSuggestion,
  deleteSuggestion,
  seedDefaultSuggestions,
};