/**
 * Custom Error class for operational errors (HTTP errors we intentionally throw)
 */
class AppError extends Error {
    constructor(message, statusCode) {
        super(message);
        this.statusCode = statusCode;
        this.status = statusCode >= 400 && statusCode < 500 ? 'fail' : 'error';
        this.isOperational = true;  // Distinguish from programming errors
        Error.captureStackTrace(this, this.constructor);
    }
}

module.exports = AppError;
