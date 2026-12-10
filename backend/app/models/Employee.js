const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const employeeSchema = new mongoose.Schema(
  {
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Employee name is required'],
      trim: true,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
    },
    phone: {
      type: String,
      trim: true,
    },
    designation: {
      type: String,
      trim: true,
    },
    // Employee's own login credential, auto-generated when the company
    // creates the employee (see employeeController.createEmployee).
    // sparse+unique so legacy rows created before this field existed
    // don't collide on `null`.
    loginId: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
      lowercase: true,
    },
    password: {
      type: String,
      minlength: [6, 'Password must be at least 6 characters'],
      select: false,
    },
    mustChangePassword: {
      type: Boolean,
      default: false,
    },
    // Unique public identifier encoded in the employee's QR code.
    // Deliberately decoupled from _id so it can be rotated/regenerated
    // without changing the employee record's identity.
    qrCode: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    // Base64 PNG data URL, generated at creation time and cached so the
    // company dashboard doesn't need to regenerate it on every fetch.
    qrCodeImage: {
      type: String,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    scanCount: {
      type: Number,
      default: 0,
    },
    lastScannedAt: {
      type: Date,
    },
  },
  { timestamps: true }
);

employeeSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.password;
    delete ret.__v;
    return ret;
  },
});

employeeSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password') || !this.password) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

employeeSchema.methods.matchPassword = async function matchPassword(enteredPassword) {
  if (!this.password) return false;
  return bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('Employee', employeeSchema);
