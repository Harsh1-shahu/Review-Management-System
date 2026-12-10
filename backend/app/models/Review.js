const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema(
  {
    employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employee',
      required: true,
      index: true,
    },
    // Denormalized for fast company-scoped queries without an extra
    // employee lookup/populate on every list/stats request.
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true,
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    // The final text the customer copied (may be an edited version of
    // the selected suggestion).
    reviewText: {
      type: String,
      required: [true, 'Review text is required'],
      trim: true,
      maxlength: [2000, 'Review text cannot exceed 2000 characters'],
    },
    suggestion: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Suggestion',
    },
    customerName: {
      type: String,
      trim: true,
    },
    customerContact: {
      type: String,
      trim: true,
    },
    ipAddress: {
      type: String,
    },
    userAgent: {
      type: String,
    },
  },
  { timestamps: true }
);

reviewSchema.index({ company: 1, createdAt: -1 });
reviewSchema.index({ employee: 1, createdAt: -1 });

reviewSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('Review', reviewSchema);
