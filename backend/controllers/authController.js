const jwt = require('jsonwebtoken');
const { body } = require('express-validator');
const User = require('../models/User');
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/AppError');
const { sendSuccess, sendError } = require('../utils/apiResponse');
const { sendWelcomeEmail } = require('../services/emailService');

// ------- Helper: Sign JWT -------
const signToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    });
};

// ------- Helper: Send token in response -------
const createSendToken = (user, statusCode, res, message = 'Success') => {
    const token = signToken(user._id);

    // Set httpOnly cookie
    const cookieOptions = {
        expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: process.env.NODE_ENV === 'production' ? 'None' : 'Lax',
    };

    res.cookie('jwt', token, cookieOptions);

    // Remove password from response
    user.password = undefined;

    return sendSuccess(res, statusCode, message, { token, user });
};

// ------- Validation Rules -------
exports.registerValidation = [
    body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 50 }).withMessage('Name too long'),
    body('email').trim().isEmail().withMessage('Please enter a valid email').normalizeEmail(),
    body('phone').trim().matches(/^[6-9]\d{9}$/).withMessage('Enter a valid 10-digit Indian mobile number'),
    body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
        .matches(/\d/).withMessage('Password must contain at least one number'),
    body('role').optional().isIn(['buyer', 'renter']).withMessage('Role must be buyer or renter'),
];

exports.loginValidation = [
    body('email').trim().isEmail().withMessage('Please enter a valid email').normalizeEmail(),
    body('password').notEmpty().withMessage('Password is required'),
];

// ------- REGISTER -------
exports.register = catchAsync(async (req, res, next) => {
    const { name, email, phone, password, role } = req.body;

    // Prevent admin self-registration
    if (role === 'admin') {
        return next(new AppError('Admin accounts cannot be self-registered.', 403));
    }

    // Check if email already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
        console.log(`❌ Registration failed: Email ${email} already taken`);
        return next(new AppError('An account with this email already exists.', 409));
    }

    console.log(`👤 Creating user: ${name} (${email}) as ${role || 'buyer'}`);

    const user = await User.create({
        name,
        email,
        phone,
        password,
        role: role || 'buyer',
    });

    // Send welcome email (non-blocking)
    sendWelcomeEmail({ to: email, name, role: user.role }).catch((err) =>
        console.error('Welcome email failed:', err.message)
    );

    createSendToken(user, 201, res, 'Account created successfully! Welcome to Pick nd Drop.');
});

// ------- LOGIN -------
exports.login = catchAsync(async (req, res, next) => {
    const { email, password, role } = req.body;
    console.log(`🔑 Login attempt: ${email} as ${role}`);

    // Find user and include password (select: false on model)
    const user = await User.findOne({ email }).select('+password');

    if (!user) {

        return next(new AppError('Invalid email or password.', 401));
    }

    if (!(await user.comparePassword(password))) {
        console.log(`❌ Password mismatch for: ${email}`);
        return next(new AppError('Invalid email or password.', 401));
    }

    // Admin login: verify role matches
    if (role === 'admin' && user.role !== 'admin') {
        return next(new AppError('Invalid credentials for admin login.', 401));
    }

    if (user.isSuspended) {
        return next(new AppError('Your account has been suspended. Please contact support.', 403));
    }

    createSendToken(user, 200, res, 'Logged in successfully!');
});

// ------- LOGOUT -------
exports.logout = (req, res) => {
    res.cookie('jwt', 'logged_out', {
        expires: new Date(Date.now() + 5000), // expire in 5 seconds
        httpOnly: true,
    });
    return sendSuccess(res, 200, 'Logged out successfully');
};

// ------- GET CURRENT USER -------
exports.getMe = catchAsync(async (req, res, next) => {
    const user = await User.findById(req.user._id);
    if (!user) return next(new AppError('User not found', 404));
    sendSuccess(res, 200, 'User profile fetched', { user });
});

// ------- UPDATE PROFILE -------
exports.updateProfile = catchAsync(async (req, res, next) => {
    const { name, phone, licenseNumber, aadhaarNumber } = req.body;

    const updatedFields = {};
    if (name) updatedFields.name = name;
    if (phone) updatedFields.phone = phone;
    if (licenseNumber) updatedFields.licenseNumber = licenseNumber;
    if (aadhaarNumber) updatedFields.aadhaarNumber = aadhaarNumber;

    // Handle profile image upload
    if (req.file && req.file.path) {
        updatedFields.profileImage = req.file.path;
    }

    const user = await User.findByIdAndUpdate(req.user._id, updatedFields, {
        new: true,
        runValidators: true,
    });

    sendSuccess(res, 200, 'Profile updated successfully', { user });
});

// ------- CHANGE PASSWORD -------
exports.changePassword = catchAsync(async (req, res, next) => {
    const { currentPassword, newPassword } = req.body;

    const user = await User.findById(req.user._id).select('+password');

    if (!(await user.comparePassword(currentPassword))) {
        return next(new AppError('Current password is incorrect.', 400));
    }

    user.password = newPassword;
    await user.save();

    createSendToken(user, 200, res, 'Password changed successfully');
});

// ------- UPLOAD KYC -------
exports.uploadKYC = catchAsync(async (req, res, next) => {
    if (!req.files || Object.keys(req.files).length === 0) {
        return next(new AppError('Please upload KYC documents', 400));
    }

    const { cloudinary } = require('../config/cloudinary');
    const fs = require('fs');

    const uploadToCloudinary = (filePath, originalname) =>
        new Promise((resolve, reject) => {
            cloudinary.uploader.upload(
                filePath,
                { folder: 'picknddrop/kyc', resource_type: 'auto' },
                (error, result) => {
                    // clean up temp file regardless
                    fs.unlink(filePath, () => {});
                    if (error) return reject(error);
                    resolve(result.secure_url);
                }
            );
        });

    const kycUpdate = {};
    if (req.files.license) {
        kycUpdate['kycDocuments.license'] = await uploadToCloudinary(
            req.files.license[0].path,
            req.files.license[0].originalname
        );
    }
    if (req.files.aadhaar) {
        kycUpdate['kycDocuments.aadhaar'] = await uploadToCloudinary(
            req.files.aadhaar[0].path,
            req.files.aadhaar[0].originalname
        );
    }

    const user = await User.findByIdAndUpdate(
        req.user._id,
        { ...kycUpdate, isKYCSubmitted: true },
        { new: true }
    );

    sendSuccess(res, 200, 'KYC documents uploaded successfully. Awaiting verification.', { user });
});

// ------- TOGGLE WISHLIST -------
exports.toggleWishlist = catchAsync(async (req, res, next) => {
    const { vehicleId } = req.params;
    const user = await User.findById(req.user._id);

    const index = user.wishlist.indexOf(vehicleId);
    if (index > -1) {
        user.wishlist.splice(index, 1);
        await user.save();
        return sendSuccess(res, 200, 'Removed from wishlist', { wishlist: user.wishlist });
    } else {
        user.wishlist.push(vehicleId);
        await user.save();
        return sendSuccess(res, 200, 'Added to wishlist', { wishlist: user.wishlist });
    }
});

// ------- GET WISHLIST -------
exports.getWishlist = catchAsync(async (req, res, next) => {
    const user = await User.findById(req.user._id).populate({
        path: 'wishlist',
        populate: { path: 'ownerId', select: 'name' },
    });
    sendSuccess(res, 200, 'Wishlist fetched', { wishlist: user.wishlist });
});

// ------- FORGOT PASSWORD -------
exports.forgotPassword = catchAsync(async (req, res, next) => {
    const { email } = req.body;
    const user = await User.findOne({ email });
    if (!user) return next(new AppError('No account found with that email address.', 404));

    const crypto = require('crypto');
    const resetToken = crypto.randomBytes(32).toString('hex');
    user.resetPasswordToken = crypto.createHash('sha256').update(resetToken).digest('hex');
    user.resetPasswordExpire = Date.now() + 10 * 60 * 1000; // 10 minutes
    await user.save({ validateBeforeSave: false });

    const resetUrl = `${process.env.CLIENT_URL || 'http://localhost:5173'}/reset-password/${resetToken}`;
    try {
        const { sendPasswordResetEmail } = require('../services/emailService');
        await sendPasswordResetEmail({ to: user.email, name: user.name, resetUrl });
        sendSuccess(res, 200, 'Password reset link sent to your email.');
    } catch {
        user.resetPasswordToken = undefined;
        user.resetPasswordExpire = undefined;
        await user.save({ validateBeforeSave: false });
        return next(new AppError('Failed to send email. Please try again later.', 500));
    }
});

// ------- RESET PASSWORD -------
exports.resetPassword = catchAsync(async (req, res, next) => {
    const crypto = require('crypto');
    const hashedToken = crypto.createHash('sha256').update(req.params.token).digest('hex');
    const user = await User.findOne({
        resetPasswordToken: hashedToken,
        resetPasswordExpire: { $gt: Date.now() },
    });

    if (!user) return next(new AppError('Reset token is invalid or has expired. Please request a new one.', 400));
    if (!req.body.password || req.body.password.length < 8) {
        return next(new AppError('Password must be at least 8 characters.', 400));
    }

    user.password = req.body.password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save();

    createSendToken(user, 200, res, 'Password reset successful!');
});
