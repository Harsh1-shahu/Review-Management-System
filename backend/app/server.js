require('dotenv').config();

const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const connectDB = require('./config/db');

const healthRoutes = require('./routes/healthRoutes');
const adminAuthRoutes = require('./routes/adminAuthRoutes');
const adminRoutes = require('./routes/adminRoutes');
const companyAuthRoutes = require('./routes/companyAuthRoutes');
const companyRoutes = require('./routes/companyRoutes');
const employeeRoutes = require('./routes/employeeRoutes');
const employeeAuthRoutes = require('./routes/employeeAuthRoutes');
const employeeSelfRoutes = require('./routes/employeeSelfRoutes');
const suggestionRoutes = require('./routes/suggestionRoutes');
const reviewRoutes = require('./routes/reviewRoutes');
const publicRoutes = require('./routes/publicRoutes');

const { notFound, errorHandler } = require('./middleware/errorMiddleware');

if (!process.env.JWT_SECRET) {
  console.error('FATAL ERROR: JWT_SECRET is not defined in environment variables.');
  process.exit(1);
}

const PORT = process.env.PORT || 5000;

const app = express();

// Needed for req.ip to reflect the real client IP if this ever sits
// behind a reverse proxy / load balancer.
app.set('trust proxy', true);

// Core middleware
app.use(helmet());
app.use(express.json({ limit: '2mb' }));
app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true,
  })
);
if (process.env.NODE_ENV !== 'production') {
  app.use(morgan('dev'));
}

// Uploaded company logos. helmet's default same-origin resource policy would stop
// the frontend (a different origin) from displaying them, so allow it for this path only.
app.use(
  '/uploads',
  express.static(path.join(__dirname, 'uploads'), {
    maxAge: '7d',
    setHeaders: (res) => {
      res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    },
  })
);

// Routes
app.use('/api/health', healthRoutes);

app.use('/api/admin/auth', adminAuthRoutes);
app.use('/api/admin', adminRoutes);

app.use('/api/company/auth', companyAuthRoutes);
app.use('/api/company/employees', employeeRoutes);
app.use('/api/company/suggestions', suggestionRoutes);
app.use('/api/company/reviews', reviewRoutes);
app.use('/api/company', companyRoutes);

app.use('/api/employee/auth', employeeAuthRoutes);
app.use('/api/employee', employeeSelfRoutes);

app.use('/api/public', publicRoutes);

// 404 + centralized error handling (must come after routes)
app.use(notFound);
app.use(errorHandler);

// Connect to MongoDB first, only start the server on success
const startServer = async () => {
  try {
    await connectDB();

    app.listen(PORT, () => {
      console.log(`Server listening on port ${PORT}`);
    });
  } catch (error) {
    console.error(`Failed to start server: ${error.message}`);
    process.exit(1);
  }
};

startServer();

module.exports = app;
