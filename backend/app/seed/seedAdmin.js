// Creates the Master Admin account. There is deliberately no public
// "register admin" API endpoint - the only way to create a Master Admin
// is by running this script, so run it once before using the system.
//
// Usage:
//   npm run seed:admin
//
// Configure credentials via .env (ADMIN_NAME / ADMIN_EMAIL / ADMIN_PASSWORD)
// or accept the defaults below.

require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Admin = require('../models/Admin');

const run = async () => {
  try {
    await connectDB();

    const email = (process.env.ADMIN_EMAIL || 'admin@reviewsystem.com').toLowerCase();
    const password = process.env.ADMIN_PASSWORD || 'Admin@123';
    const name = process.env.ADMIN_NAME || 'Master Admin';

    const existing = await Admin.findOne({ email });

    if (existing) {
      console.log(`An admin with email "${email}" already exists. Skipping creation.`);
    } else {
      await Admin.create({ name, email, password });
      console.log('Master admin created successfully:');
      console.log(`  Email:    ${email}`);
      console.log(`  Password: ${password}`);
      console.log('Log in and change this password via PUT /api/admin/auth/change-password.');
    }
  } catch (error) {
    console.error('Failed to seed admin:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
};

run();
