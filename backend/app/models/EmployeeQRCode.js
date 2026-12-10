const mongoose = require('mongoose');

const employeeQRCodeSchema = new mongoose.Schema(
  {
    employeeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employee',
      required: true,
      index: true,
    },

    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true,
    },

    qrToken: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
    },

    reviewUrl: {
      type: String,
      required: true,
      trim: true,
    },

    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

employeeQRCodeSchema.index({
  companyId: 1,
  employeeId: 1,
});

module.exports = mongoose.model('EmployeeQRCode', employeeQRCodeSchema);