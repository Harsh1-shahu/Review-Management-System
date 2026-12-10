const jwt = require('jsonwebtoken');

const asyncHandler = require('../utils/asyncHandler');
const Admin = require('../models/Admin');
const Company = require('../models/Company');
const Employee = require('../models/Employee');

const protect = asyncHandler(async (req, res, next) => {
  let token;

  const authHeader = req.headers.authorization;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.split(' ')[1];
  }

  if (!token) {
    res.status(401);
    throw new Error('Not authorized, no token provided');
  }

  const decoded = jwt.verify(token, process.env.JWT_SECRET);

  // Master Admin
  if (
    decoded.accessType === 'MasterAdmin' ||
    decoded.role === 'admin'
  ) {
    const admin = await Admin.findById(decoded.id);

    if (!admin || !admin.isActive) {
      res.status(401);
      throw new Error('Not authorized, admin account not found or inactive');
    }

    req.user = admin;
    req.userRole = 'admin';
    req.accessType = 'MasterAdmin';
  }

  // Company
  else if (
    decoded.accessType === 'Company' ||
    decoded.role === 'company'
  ) {
    const company = await Company.findById(decoded.id);

    if (!company || !company.isActive) {
      res.status(401);
      throw new Error(
        'Not authorized, company account not found or inactive'
      );
    }

    // Always use companyId from verified JWT.
    // Never trust companyId sent by frontend.
    req.user = company;
    req.userRole = 'company';
    req.accessType = 'Company';
    req.companyId = decoded.companyId || company._id.toString();
  }

  // Employee
  else if (
    decoded.accessType === 'Employee' ||
    decoded.role === 'employee'
  ) {
    const employee = await Employee.findById(decoded.id);

    if (!employee || !employee.isActive) {
      res.status(401);
      throw new Error(
        'Not authorized, employee account not found or inactive'
      );
    }

    // Defense in depth: an employee of a deactivated company loses
    // access immediately, even if their own row is still isActive.
    const company = await Company.findById(employee.company);

    if (!company || !company.isActive) {
      res.status(401);
      throw new Error(
        'Not authorized, company account is inactive'
      );
    }

    req.user = employee;
    req.userRole = 'employee';
    req.accessType = 'Employee';
    req.companyId = decoded.companyId || employee.company.toString();
    req.employeeId = employee._id.toString();
  }

  else {
    res.status(401);
    throw new Error('Not authorized, invalid token');
  }

  next();
});

const authorize = (...roles) => (req, res, next) => {
  if (!req.userRole || !roles.includes(req.userRole)) {
    res.status(403);
    throw new Error(
      `Access denied. This endpoint requires role: ${roles.join(' or ')}`
    );
  }

  next();
};

module.exports = {
  protect,
  authorize,
};