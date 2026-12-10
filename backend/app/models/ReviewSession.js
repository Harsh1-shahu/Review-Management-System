const mongoose = require('mongoose');

const reviewSessionSchema = new mongoose.Schema({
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
  sessionToken: {
    type: String,
    required: true,
    unique: true,
    index: true,
  },
  selectedRating: {
    type: Number,
    min: 1,
    max: 5,
    default: null,
  },
  selectedSuggestionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Suggestion',
    default: null,
  },
  startedAt: {
    type: Date,
    default: Date.now,
  },
  suggestionSelectedAt: {
    type: Date,
    default: null,
  },
  copiedAt: {
    type: Date,
    default: null,
  },
  googleRedirectedAt: {
    type: Date,
    default: null,
  },
  completedAt: {
    type: Date,
    default: null,
  },
}, {
  timestamps: true,
});

reviewSessionSchema.index({
  companyId: 1,
  employeeId: 1,
  createdAt: -1,
});

module.exports = mongoose.model(
  'ReviewSession',
  reviewSessionSchema
);