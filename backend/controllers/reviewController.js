const Review = require('../models/Review');
const Booking = require('../models/Booking');
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/apiResponse');

// ------- CREATE REVIEW -------
exports.createReview = catchAsync(async (req, res, next) => {
    const { vehicleId, bookingId, rating, comment } = req.body;

    // Verify booking belongs to user and is completed
    const booking = await Booking.findById(bookingId);
    if (!booking) return next(new AppError('Booking not found', 404));
    if (booking.userId.toString() !== req.user._id.toString()) {
        return next(new AppError('You can only review your own bookings', 403));
    }
    if (booking.bookingStatus !== 'completed') {
        return next(new AppError('You can only review completed bookings', 400));
    }
    if (booking.hasReviewed) {
        return next(new AppError('You have already reviewed this booking', 400));
    }

    const review = await Review.create({
        userId: req.user._id,
        vehicleId,
        bookingId,
        rating,
        comment,
        images: req.files ? req.files.map((f) => f.path) : [],
    });

    // Mark booking as reviewed
    booking.hasReviewed = true;
    await booking.save();

    sendSuccess(res, 201, 'Review submitted successfully', { review });
});

// ------- GET VEHICLE REVIEWS -------
exports.getVehicleReviews = catchAsync(async (req, res, next) => {
    const { page = 1, limit = 10 } = req.query;
    const total = await Review.countDocuments({ vehicleId: req.params.vehicleId });
    const reviews = await Review.find({ vehicleId: req.params.vehicleId })
        .populate('userId', 'name profileImage')
        .sort('-createdAt')
        .skip((parseInt(page) - 1) * parseInt(limit))
        .limit(parseInt(limit));

    sendSuccess(res, 200, 'Reviews fetched', reviews, {
        total, page: parseInt(page), pages: Math.ceil(total / parseInt(limit)),
    });
});

// ------- DELETE REVIEW (Admin or owner) -------
exports.deleteReview = catchAsync(async (req, res, next) => {
    const review = await Review.findById(req.params.id);
    if (!review) return next(new AppError('Review not found', 404));

    if (review.userId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
        return next(new AppError('Unauthorized', 403));
    }

    await Review.findByIdAndDelete(req.params.id);
    sendSuccess(res, 200, 'Review deleted');
});

// ------- OWNER REPLY TO REVIEW -------
exports.replyToReview = catchAsync(async (req, res, next) => {
    const { comment } = req.body;
    const review = await Review.findById(req.params.id).populate('vehicleId');
    if (!review) return next(new AppError('Review not found', 404));

    if (review.vehicleId.ownerId.toString() !== req.user._id.toString()) {
        return next(new AppError('Only the vehicle owner can reply to reviews', 403));
    }

    review.ownerReply = { comment, repliedAt: new Date() };
    await review.save();

    sendSuccess(res, 200, 'Reply added', { review });
});
