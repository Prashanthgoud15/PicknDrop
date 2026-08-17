const User = require('../models/User');
const Vehicle = require('../models/Vehicle');
const Booking = require('../models/Booking');
const Payment = require('../models/Payment');
const Review = require('../models/Review');
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/apiResponse');
const {
    getPlatformCommissionPercent,
    setPlatformCommissionPercent,
} = require('../services/platformSettings');

// ------- ADMIN DASHBOARD STATS -------
exports.getDashboardStats = catchAsync(async (req, res, next) => {
    const [
        totalUsers, totalRenters, totalBuyers,
        totalVehicles, pendingVehicles,
        totalBookings, activeBookings,
        allPayments,
    ] = await Promise.all([
        User.countDocuments({ role: { $ne: 'admin' } }),
        User.countDocuments({ role: 'renter' }),
        User.countDocuments({ role: 'buyer' }),
        Vehicle.countDocuments(),
        Vehicle.countDocuments({ isApproved: false }),
        Booking.countDocuments(),
        Booking.countDocuments({ bookingStatus: 'approved' }),
        Payment.find({ status: 'paid' }).select('amount'),
    ]);

    const totalRevenue = allPayments.reduce((sum, p) => sum + p.amount, 0);
    const paidBookings = await Booking.find({ paymentStatus: 'paid' }).select('platformFee');
    const platformRevenue = paidBookings.reduce((sum, booking) => sum + (booking.platformFee || 0), 0);
    const commissionPercent = await getPlatformCommissionPercent();

    // Monthly booking trend (last 6 months)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const bookingTrend = await Booking.aggregate([
        { $match: { createdAt: { $gte: sixMonthsAgo } } },
        {
            $group: {
                _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
                count: { $sum: 1 },
                revenue: { $sum: '$totalAmount' },
            },
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
        {
            $project: {
                month: {
                    $dateToString: {
                        format: '%Y-%m',
                        date: { $dateFromParts: { year: '$_id.year', month: '$_id.month', day: 1 } },
                    },
                },
                count: 1,
                revenue: 1,
                _id: 0,
            },
        },
    ]);

    sendSuccess(res, 200, 'Dashboard stats', {
        users: { total: totalUsers, renters: totalRenters, buyers: totalBuyers },
        vehicles: { total: totalVehicles, pending: pendingVehicles },
        bookings: { total: totalBookings, active: activeBookings },
        revenue: { total: totalRevenue, platform: platformRevenue },
        commissionRate: commissionPercent / 100,
        commissionPercent,
        bookingTrend,
    });
});

// ------- GET ALL USERS -------
exports.getAllUsers = catchAsync(async (req, res, next) => {
    const { role, isVerified, page = 1, limit = 20, search } = req.query;
    const filter = { role: { $ne: 'admin' } };
    if (role) filter.role = role;
    if (isVerified !== undefined) filter.isVerified = isVerified === 'true';
    if (search) {
        filter.$or = [
            { name: { $regex: search, $options: 'i' } },
            { email: { $regex: search, $options: 'i' } },
        ];
    }

    const total = await User.countDocuments(filter);
    const users = await User.find(filter)
        .select('-password')
        .sort('-createdAt')
        .skip((parseInt(page) - 1) * parseInt(limit))
        .limit(parseInt(limit));

    sendSuccess(res, 200, 'Users fetched', users, {
        total, page: parseInt(page), pages: Math.ceil(total / parseInt(limit)),
    });
});

// ------- SUSPEND / UNSUSPEND USER -------
exports.toggleUserSuspension = catchAsync(async (req, res, next) => {
    const user = await User.findById(req.params.id);
    if (!user) return next(new AppError('User not found', 404));
    if (user.role === 'admin') return next(new AppError('Cannot suspend admin', 403));

    user.isSuspended = !user.isSuspended;
    await user.save();

    sendSuccess(res, 200, `User ${user.isSuspended ? 'suspended' : 'activated'} successfully`, {
        user: { _id: user._id, name: user.name, isSuspended: user.isSuspended },
    });
});

// ------- VERIFY KYC -------
exports.verifyKYC = catchAsync(async (req, res, next) => {
    const { userId } = req.params;
    const user = await User.findById(userId);
    if (!user) return next(new AppError('User not found', 404));

    user.isVerified = true;
    await user.save();

    sendSuccess(res, 200, 'User KYC verified successfully', { user });
});

// ------- REJECT KYC -------
exports.rejectKYC = catchAsync(async (req, res, next) => {
    const { userId } = req.params;
    const user = await User.findById(userId);
    if (!user) return next(new AppError('User not found', 404));

    user.isVerified = false;
    user.isKYCSubmitted = false;
    // Optionally clear documents so they have to re-upload
    user.kycDocuments = { aadhaar: '', license: '' };
    await user.save();

    sendSuccess(res, 200, 'User KYC rejected successfully', { user });
});

// ------- GET ALL VEHICLES (Admin) -------
exports.getAllVehiclesAdmin = catchAsync(async (req, res, next) => {
    const { isApproved, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (isApproved !== undefined) filter.isApproved = isApproved === 'true';

    const total = await Vehicle.countDocuments(filter);
    const vehicles = await Vehicle.find(filter)
        .populate('ownerId', 'name email phone isVerified')
        .sort('-createdAt')
        .skip((parseInt(page) - 1) * parseInt(limit))
        .limit(parseInt(limit));

    sendSuccess(res, 200, 'All vehicles', vehicles, {
        total, page: parseInt(page), pages: Math.ceil(total / parseInt(limit)),
    });
});

// ------- APPROVE / REJECT VEHICLE -------
exports.approveVehicle = catchAsync(async (req, res, next) => {
    const { isApproved } = req.body;
    const vehicle = await Vehicle.findByIdAndUpdate(
        req.params.id,
        { isApproved },
        { new: true }
    ).populate('ownerId', 'name email');

    if (!vehicle) return next(new AppError('Vehicle not found', 404));

    sendSuccess(res, 200, `Vehicle ${isApproved ? 'approved' : 'rejected'} successfully`, { vehicle });
});

// ------- GET ALL BOOKINGS (Admin) -------
exports.getAllBookingsAdmin = catchAsync(async (req, res, next) => {
    const { status, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (status) filter.bookingStatus = status;

    const total = await Booking.countDocuments(filter);
    const bookings = await Booking.find(filter)
        .populate('userId', 'name email phone')
        .populate('vehicleId', 'vehicleName brand images')
        .populate('renterId', 'name email')
        .sort('-createdAt')
        .skip((parseInt(page) - 1) * parseInt(limit))
        .limit(parseInt(limit));

    sendSuccess(res, 200, 'All bookings', bookings, {
        total, page: parseInt(page), pages: Math.ceil(total / parseInt(limit)),
    });
});

// ------- GET ALL PAYMENTS (Admin) -------
exports.getAllPayments = catchAsync(async (req, res, next) => {
    const { page = 1, limit = 20 } = req.query;
    const total = await Payment.countDocuments();
    const payments = await Payment.find()
        .populate('userId', 'name email')
        .populate({
            path: 'bookingId',
            populate: [
                { path: 'vehicleId', select: 'vehicleName brand' },
                { path: 'renterId', select: 'name email phone' },
            ],
        })
        .sort('-createdAt')
        .skip((parseInt(page) - 1) * parseInt(limit))
        .limit(parseInt(limit));

    sendSuccess(res, 200, 'All payments', payments, {
        total, page: parseInt(page), pages: Math.ceil(total / parseInt(limit)),
    });
});

// ------- UPDATE COMMISSION RATE -------
exports.updateCommission = (req, res) => {
    const rawCommission = req.body.commission ?? req.body.commissionRate;
    const commission = Number(rawCommission);
    if (!Number.isFinite(commission) || commission < 0 || commission > 50) {
        return res.status(400).json({ success: false, message: 'Commission must be between 0 and 50%' });
    }
    setPlatformCommissionPercent(commission, req.user?._id)
        .then(() => {
            process.env.PLATFORM_COMMISSION = commission.toString();
            sendSuccess(res, 200, `Platform commission updated to ${commission}%`, {
                commission,
                commissionRate: commission / 100,
            });
        })
        .catch(() => {
            res.status(500).json({ success: false, message: 'Failed to persist commission settings' });
        });
};

// ------- GET LATE RETURN POLICY -------
exports.getLateReturnPolicy = (req, res) => {
    const policy = {
        graceMinutes: parseInt(process.env.LATE_RETURN_GRACE_MINUTES || '15', 10),
        lateMultiplier: parseFloat(process.env.LATE_RETURN_MULTIPLIER || '1.5'),
        dailyCapMultiplier: parseFloat(process.env.LATE_RETURN_DAILY_CAP_MULTIPLIER || '1.0'),
    };

    sendSuccess(res, 200, 'Late return policy fetched', { policy });
};

// ------- UPDATE LATE RETURN POLICY -------
exports.updateLateReturnPolicy = (req, res) => {
    const {
        graceMinutes,
        lateMultiplier,
        dailyCapMultiplier,
    } = req.body;

    const nextGrace = graceMinutes !== undefined
        ? parseInt(graceMinutes, 10)
        : parseInt(process.env.LATE_RETURN_GRACE_MINUTES || '15', 10);
    const nextMultiplier = lateMultiplier !== undefined
        ? parseFloat(lateMultiplier)
        : parseFloat(process.env.LATE_RETURN_MULTIPLIER || '1.5');
    const nextCap = dailyCapMultiplier !== undefined
        ? parseFloat(dailyCapMultiplier)
        : parseFloat(process.env.LATE_RETURN_DAILY_CAP_MULTIPLIER || '1.0');

    if (Number.isNaN(nextGrace) || nextGrace < 0 || nextGrace > 240) {
        return res.status(400).json({ success: false, message: 'graceMinutes must be between 0 and 240' });
    }
    if (Number.isNaN(nextMultiplier) || nextMultiplier < 1 || nextMultiplier > 5) {
        return res.status(400).json({ success: false, message: 'lateMultiplier must be between 1 and 5' });
    }
    if (Number.isNaN(nextCap) || nextCap < 0.5 || nextCap > 3) {
        return res.status(400).json({ success: false, message: 'dailyCapMultiplier must be between 0.5 and 3' });
    }

    process.env.LATE_RETURN_GRACE_MINUTES = String(nextGrace);
    process.env.LATE_RETURN_MULTIPLIER = String(nextMultiplier);
    process.env.LATE_RETURN_DAILY_CAP_MULTIPLIER = String(nextCap);

    sendSuccess(res, 200, 'Late return policy updated', {
        policy: {
            graceMinutes: nextGrace,
            lateMultiplier: nextMultiplier,
            dailyCapMultiplier: nextCap,
        },
    });
};

// ------- GET RENTER PAYOUT QUEUE (Admin) -------
exports.getPayoutQueue = catchAsync(async (req, res, next) => {
    const { status = 'held', page = 1, limit = 20 } = req.query;

    const filter = {
        paymentStatus: 'paid',
        bookingStatus: 'completed',
    };
    if (status === 'held') {
        filter['payout.status'] = { $in: ['held', 'not_eligible'] };
    } else if (status !== 'all') {
        filter['payout.status'] = status;
    }

    const total = await Booking.countDocuments(filter);
    const payouts = await Booking.find(filter)
        .populate('userId', 'name email')
        .populate('renterId', 'name email phone')
        .populate('vehicleId', 'vehicleName brand')
        .populate('payout.releasedBy', 'name email')
        .sort('-updatedAt')
        .skip((parseInt(page, 10) - 1) * parseInt(limit, 10))
        .limit(parseInt(limit, 10));

    const summary = {
        totalHeldAmount: payouts
            .filter((b) => (b.payout?.status || 'not_eligible') === 'held')
            .reduce((sum, b) => sum + (b.baseAmount || 0), 0),
        totalReleasedAmount: payouts
            .filter((b) => b.payout?.status === 'released')
            .reduce((sum, b) => sum + (b.payout?.releasedAmount || b.baseAmount || 0), 0),
    };

    sendSuccess(res, 200, 'Payout queue fetched', {
        payouts,
        summary,
    }, {
        total,
        page: parseInt(page, 10),
        pages: Math.ceil(total / parseInt(limit, 10)),
    });
});

// ------- RELEASE RENTER PAYOUT (Admin) -------
exports.releaseRenterPayout = catchAsync(async (req, res, next) => {
    const { bookingId } = req.params;
    const { amount, note } = req.body || {};

    const booking = await Booking.findById(bookingId)
        .populate('renterId', 'name email')
        .populate('vehicleId', 'vehicleName brand');

    if (!booking) return next(new AppError('Booking not found', 404));
    if (booking.paymentStatus !== 'paid') {
        return next(new AppError('Only paid bookings are eligible for renter payout', 400));
    }
    if (booking.bookingStatus !== 'completed') {
        return next(new AppError('Payout can be released only after booking is completed', 400));
    }
    if (booking.dispute?.isDisputed || booking.bookingStatus === 'disputed') {
        return next(new AppError('Resolve dispute before releasing payout', 400));
    }
    if (booking.payout?.status === 'released') {
        return next(new AppError('Payout already released for this booking', 400));
    }

    const releasableAmount = booking.baseAmount || 0;
    const payoutAmount = amount !== undefined ? Number(amount) : releasableAmount;
    if (!Number.isFinite(payoutAmount) || payoutAmount <= 0) {
        return next(new AppError('Invalid payout amount', 400));
    }
    if (payoutAmount > releasableAmount) {
        return next(new AppError('Payout amount cannot exceed renter share (base amount)', 400));
    }
    if (payoutAmount < releasableAmount) {
        return next(new AppError(`Partial payouts are not supported. Full payout amount is ₹${releasableAmount}`, 400));
    }

    booking.payout = booking.payout || {};
    booking.payout.status = 'released';
    booking.payout.releasedAmount = payoutAmount;
    booking.payout.releasedAt = new Date();
    booking.payout.releasedBy = req.user._id;
    booking.payout.releaseNote = note || 'Released by admin';
    await booking.save();

    sendSuccess(res, 200, 'Renter payout released successfully', { booking });
});

// ------- PUBLIC STATS (No Auth Required - For Homepage) -------
exports.getPublicStats = catchAsync(async (req, res, next) => {
    const [
        totalBookings,
        approvedVehicles,
        totalUsers,
        citiesList,
        avgRating,
        commissionPercent,
    ] = await Promise.all([
        Booking.countDocuments({ bookingStatus: 'completed' }),
        Vehicle.countDocuments({ isApproved: true }),
        User.countDocuments({ role: { $in: ['buyer', 'renter'] } }),
        Booking.distinct('pickupLocation.address'),
        Review.aggregate([
            { $group: { _id: null, avgRating: { $avg: '$rating' } } },
            { $project: { avgRating: { $round: ['$avgRating', 1] }, _id: 0 } },
        ]),
        getPlatformCommissionPercent(),
    ]);

    const stats = {
        completedBookings: totalBookings,
        vehiclesListed: approvedVehicles,
        totalUsers: totalUsers,
        citiesServed: citiesList.filter(c => c).length,
        avgRating: avgRating[0]?.avgRating || null,
        commissionRate: commissionPercent / 100,
        commissionPercent,
    };

    sendSuccess(res, 200, 'Public stats', stats);
});
