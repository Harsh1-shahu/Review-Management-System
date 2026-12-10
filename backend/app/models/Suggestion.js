const mongoose = require('mongoose');

const suggestionSchema = new mongoose.Schema(
  {
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true,
    },
    rating: {
      type: Number,
      required: true,
      enum: {
        values: [1, 2, 3, 4, 5],
        message: 'Rating must be an integer between 1 and 5',
      },
    },
    // May contain the {{employeeName}} token, substituted with the
    // scanned employee's name when served on the public review page.
    text: {
      type: String,
      required: [true, 'Suggestion text is required'],
      trim: true,
      maxlength: [500, 'Suggestion text cannot exceed 500 characters'],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

suggestionSchema.index({ company: 1, rating: 1, isActive: 1 });

suggestionSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('Suggestion', suggestionSchema);
