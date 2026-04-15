const AppError = require('../utils/AppError');

/**
 * Global error handling middleware.
 * Express recognizes it as error handler because it has 4 parameters (err, req, res, next).
 */
const globalErrorHandler = (err, req, res, next) => {
    err.statusCode = err.statusCode || 500;
    err.status = err.status || 'error';

    // Log error in development
    if (process.env.NODE_ENV === 'development') {
        console.error('ERROR 💥:', err);
        return res.status(err.statusCode).json({
            success: false,
            status: err.status,
            message: err.message,
            stack: err.stack,
            error: err,
        });
    }

    // Production: sanitized errors
    let error = { ...err };
    error.message = err.message;

    // Mongoose: CastError (e.g. invalid ObjectId)
    if (err.name === 'CastError') {
        error = new AppError(`Invalid ${err.path}: ${err.value}`, 400);
    }

    // Mongoose: Duplicate key error (code 11000)
    if (err.code === 11000) {
        const field = Object.keys(err.keyValue)[0];
        error = new AppError(
            `${field.charAt(0).toUpperCase() + field.slice(1)} already exists. Please use a different value.`,
            400
        );
    }

    // Mongoose: Validation errors
    if (err.name === 'ValidationError') {
        const messages = Object.values(err.errors).map((e) => e.message);
        error = new AppError(`Validation failed: ${messages.join('. ')}`, 400);
    }

    // JWT errors
    if (err.name === 'JsonWebTokenError') {
        error = new AppError('Invalid token. Please login again.', 401);
    }
    if (err.name === 'TokenExpiredError') {
        error = new AppError('Your session has expired. Please login again.', 401);
    }

    // Multer errors
    if (err.code === 'LIMIT_FILE_SIZE') {
        error = new AppError('File too large. Maximum size allowed is 10MB.', 400);
    }

    // Operational errors: send meaningful message
    if (error.isOperational) {
        return res.status(error.statusCode).json({
            success: false,
            message: error.message,
        });
    }

    // Programming or unknown errors: don't leak details
    console.error('UNEXPECTED ERROR 💥:', err);
    return res.status(500).json({
        success: false,
        message: 'Something went wrong on our end. Please try again later.',
    });
};

module.exports = globalErrorHandler;
