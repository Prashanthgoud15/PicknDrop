const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const catchAsync = require('../utils/catchAsync');

/**
 * Middleware: Verify JWT and attach user to req
 */
const protect = catchAsync(async (req, res, next) => {
    let token;

    // 1. Get token from Authorization header or cookie
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        token = req.headers.authorization.split(' ')[1];
    } else if (req.cookies && req.cookies.jwt) {
        token = req.cookies.jwt;
    }

    if (!token) {
        return next(new AppError('You are not logged in. Please login to access this resource.', 401));
    }

    // 2. Verify token
    let decoded;
    try {
        decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
        if (err.name === 'TokenExpiredError') {
            return next(new AppError('Your session has expired. Please login again.', 401));
        }
        return next(new AppError('Invalid token. Please login again.', 401));
    }

    // 3. Check if user still exists
    const user = await User.findById(decoded.id).select('-password');
    if (!user) {
        return next(new AppError('User belonging to this token no longer exists.', 401));
    }

    // 4. Check if user is suspended
    if (user.isSuspended) {
        return next(new AppError('Your account has been suspended. Contact support.', 403));
    }

    req.user = user;
    next();
});

/**
 * Middleware: Restrict access to specific roles (RBAC)
 * Usage: restrictTo('admin', 'renter')
 */
const restrictTo = (...roles) => {
    return (req, res, next) => {
        if (!roles.includes(req.user.role)) {
            return next(
                new AppError(`Access denied. This route is restricted to: ${roles.join(', ')}`, 403)
            );
        }
        next();
    };
};

/**
 * Middleware: Optional auth (attach user if token exists, but don't block)
 */
const optionalAuth = catchAsync(async (req, res, next) => {
    let token;
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        token = req.headers.authorization.split(' ')[1];
    } else if (req.cookies && req.cookies.jwt) {
        token = req.cookies.jwt;
    }

    if (token) {
        try {
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            const user = await User.findById(decoded.id).select('-password');
            if (user && !user.isSuspended) {
                req.user = user;
            }
        } catch {
            // Token invalid, proceed as guest
        }
    }
    next();
});

module.exports = { protect, restrictTo, optionalAuth };
