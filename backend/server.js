const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env'), override: true });
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');

const connectDB = require('./config/db');
const globalErrorHandler = require('./middleware/errorHandler');
const AppError = require('./utils/AppError');
const { startOverdueScheduler, stopOverdueScheduler } = require('./services/overdueScheduler');

// Route imports
const authRoutes = require('./routes/authRoutes');
const vehicleRoutes = require('./routes/vehicleRoutes');
const bookingRoutes = require('./routes/bookingRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const reviewRoutes = require('./routes/reviewRoutes');
const adminRoutes = require('./routes/adminRoutes');

const app = express();

// Trust proxy for Render deployment (required for express-rate-limit)
app.set('trust proxy', 1);

// ─────────────────────────────────────────────
// CONNECT DATABASE
// ─────────────────────────────────────────────
connectDB();

// ─────────────────────────────────────────────
// SECURITY MIDDLEWARE
// ─────────────────────────────────────────────
app.use(helmet());

// CORS - Allow requests from frontend
app.use(
    cors({
        origin: [process.env.CLIENT_URL, 'http://localhost:5173', 'http://localhost:5174'].filter(Boolean),
        credentials: true,
        methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization'],
    })
);

// Global rate limiter: max 200 req per 15 min per IP
const globalLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 200,
    message: { success: false, message: 'Too many requests from this IP. Please try again later.' },
});
app.use('/api', globalLimiter);

// ─────────────────────────────────────────────
// GENERAL MIDDLEWARE
// ─────────────────────────────────────────────
app.use(cookieParser());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

if (process.env.NODE_ENV === 'development') {
    app.use(morgan('dev'));
}

// ─────────────────────────────────────────────
// HEALTH CHECK
// ─────────────────────────────────────────────
app.get('/health', (req, res) => {
    res.status(200).json({
        success: true,
        message: '🚗 Pick nd Drop API is running',
        timestamp: new Date().toISOString(),
        environment: process.env.NODE_ENV,
    });
});
app.get('/api/health', (req, res) => { res.json({ status: 'ok', uptime: process.uptime() }); });

// ─────────────────────────────────────────────
// API ROUTES
// ─────────────────────────────────────────────
const API_VERSION = '/api/v1';

app.use(`${API_VERSION}/auth`, authRoutes);
app.use(`${API_VERSION}/vehicles`, vehicleRoutes);
app.use(`${API_VERSION}/bookings`, bookingRoutes);
app.use(`${API_VERSION}/payments`, paymentRoutes);
app.use(`${API_VERSION}/reviews`, reviewRoutes);
app.use(`${API_VERSION}/admin`, adminRoutes);

// ─────────────────────────────────────────────
// 404 HANDLER (for undefined routes)
// ─────────────────────────────────────────────
app.use((req, res, next) => {
    next(new AppError(`Route ${req.originalUrl} not found on this server.`, 404));
});

// ─────────────────────────────────────────────
// GLOBAL ERROR HANDLER
// ─────────────────────────────────────────────
app.use(globalErrorHandler);

// ─────────────────────────────────────────────
// START SERVER
// ─────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
let server;

if (require.main === module) {
    server = app.listen(PORT, () => {
        console.log(`\n🚀 Pick nd Drop Server running in ${process.env.NODE_ENV} mode`);
        console.log(`📡 API available at: http://localhost:${PORT}${API_VERSION}`);
        console.log(`❤️  Health check: http://localhost:${PORT}/health\n`);
        startOverdueScheduler();
    });

    // Handle unhandled promise rejections
    process.on('unhandledRejection', (err) => {
        console.error('💥 UNHANDLED REJECTION! Shutting down...', err.name, err.message);
        stopOverdueScheduler();
        server.close(() => process.exit(1));
    });

    // Handle uncaught exceptions
    process.on('uncaughtException', (err) => {
        console.error('💥 UNCAUGHT EXCEPTION! Shutting down...', err.name, err.message);
        stopOverdueScheduler();
        process.exit(1);
    });
}

module.exports = app;
