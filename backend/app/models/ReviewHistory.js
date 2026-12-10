const mongoose = require('mongoose');

const reviewHistorySchema = new mongoose.Schema({
  companyId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Company',
    required: true,
    index: true,
  },
  employeeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Employee',
    required: true,
    index: true,
  },
  qrCodeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'EmployeeQRCode',
    required: true,
    index: true,
  },
  reviewSessionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ReviewSession',
    required: true,
    index: true,
  },
  rating: {
    type: Number,
    required: true,
    min: 1,
    max: 5,
  },
  suggestionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Suggestion',
    default: null,
  },
  suggestionText: {
    type: String,
    trim: true,
    default: '',
  },
  googleRedirected: {
    type: Boolean,
    default: false,
  },
}, {
  timestamps: true,
});

reviewHistorySchema.index({
  companyId: 1,
  createdAt: -1,
});

module.exports = mongoose.model(
  'ReviewHistory',
  reviewHistorySchema
);