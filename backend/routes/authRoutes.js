const express = require('express');
const router = express.Router();
const rateLimit = require('express-rate-limit');
const authController = require('../controllers/authController');
const { protect, restrictTo } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { uploadProfile, uploadKYC } = require('../config/cloudinary');

// Helper: wrap multer middleware to forward errors to Express error handler
const multerUpload = (multerMiddleware) => (req, res, next) => {
    multerMiddleware(req, res, (err) => {
        if (err) {
            return next(err);
        }
        next();
    });
};

// Login rate limiter: max 10 attempts per 15 minutes
const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    message: { success: false, message: 'Too many login attempts. Please try again after 15 minutes.' },
    standardHeaders: true,
    legacyHeaders: false,
});

// Admin login rate limiter: max 5 attempts per 15 minutes
const adminLoginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5,
    message: { success: false, message: 'Too many admin login attempts. Please try again later.' },
    standardHeaders: true,
    legacyHeaders: false,
});

// Dynamic login limiter based on role
const dynamicLoginLimiter = (req, res, next) => {
    if (req.body.role === 'admin') {
        return adminLoginLimiter(req, res, next);
    }
    return loginLimiter(req, res, next);
};

// Public routes
router.post('/register', authController.registerValidation, validate, authController.register);
router.post('/login', dynamicLoginLimiter, authController.loginValidation, validate, authController.login);
router.post('/logout', authController.logout);
router.post('/forgot-password', authController.forgotPassword);
router.post('/reset-password/:token', authController.resetPassword);

// Protected routes (require login)
router.use(protect);
router.get('/me', authController.getMe);
router.patch('/update-profile', uploadProfile.single('profileImage'), authController.updateProfile);
router.patch('/change-password', authController.changePassword);

// KYC upload (renter + buyer)
router.post(
    '/upload-kyc',
    restrictTo('renter', 'buyer'),
    multerUpload(uploadKYC.fields([{ name: 'license', maxCount: 1 }, { name: 'aadhaar', maxCount: 1 }])),
    authController.uploadKYC
);

// Wishlist
router.post('/wishlist/:vehicleId', restrictTo('buyer'), authController.toggleWishlist);
router.get('/wishlist', restrictTo('buyer'), authController.getWishlist);

module.exports = router;
