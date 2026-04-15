const Razorpay = require('razorpay');
const crypto = require('crypto');
const Payment = require('../models/Payment');
const Booking = require('../models/Booking');
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/apiResponse');
const {
    sendBookingConfirmationEmail,
    sendRenterBookingConfirmedEmail,
    sendExtensionTopupReceiptEmail,
} = require('../services/emailService');

const razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
});

// ------- CREATE RAZORPAY ORDER -------
exports.createOrder = catchAsync(async (req, res, next) => {
    const { bookingId } = req.body;

    const booking = await Booking.findById(bookingId).populate('vehicleId').populate('userId');
    if (!booking) return next(new AppError('Booking not found', 404));
    if (booking.userId._id.toString() !== req.user._id.toString()) {
        return next(new AppError('Unauthorized', 403));
    }
    if (booking.paymentStatus === 'paid') {
        return next(new AppError('This booking is already paid', 400));
    }

    // Create Razorpay order
    const orderOptions = {
        amount: Math.round(booking.totalAmount * 100), // Razorpay expects paise
        currency: 'INR',
        receipt: `booking_${bookingId}`,
        notes: {
            bookingId: bookingId.toString(),
            userId: req.user._id.toString(),
            vehicleName: booking.vehicleId.vehicleName,
        },
    };

    const order = await razorpay.orders.create(orderOptions);

    // Save payment record
    await Payment.create({
        bookingId,
        userId: req.user._id,
        razorpayOrderId: order.id,
        amount: booking.totalAmount,
        currency: 'INR',
        status: 'created',
        receipt: order.receipt,
        notes: order.notes,
    });

    sendSuccess(res, 200, 'Payment order created', {
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
        keyId: process.env.RAZORPAY_KEY_ID,
        prefill: {
            name: booking.userId.name,
            email: booking.userId.email,
            contact: booking.userId.phone,
        },
    });
});

// ------- CREATE EXTENSION TOP-UP ORDER -------
exports.createExtensionOrder = catchAsync(async (req, res, next) => {
    const { bookingId } = req.body;

    const booking = await Booking.findById(bookingId)
        .populate('vehicleId', 'vehicleName')
        .populate('userId', 'name email phone');

    if (!booking) return next(new AppError('Booking not found', 404));
    if (booking.userId._id.toString() !== req.user._id.toString()) {
        return next(new AppError('Unauthorized', 403));
    }
    if (booking.extensionRequest?.status !== 'approved') {
        return next(new AppError('Extension is not approved yet', 400));
    }

    const additionalAmount = booking.extensionRequest?.additionalAmount || 0;
    if (additionalAmount <= 0) {
        return next(new AppError('No extension payment required for this booking', 400));
    }
    if (booking.extensionRequest?.paymentStatus === 'paid') {
        return next(new AppError('Extension payment already completed', 400));
    }

    const shortBookingId = bookingId.toString().slice(-10);
    const shortTs = Date.now().toString().slice(-8);

    const orderOptions = {
        amount: Math.round(additionalAmount * 100),
        currency: 'INR',
        // Keep receipt short; Razorpay rejects oversized receipt values.
        receipt: `ext_${shortBookingId}_${shortTs}`,
        notes: {
            bookingId: bookingId.toString(),
            userId: req.user._id.toString(),
            vehicleName: booking.vehicleId.vehicleName,
            paymentType: 'extension_topup',
        },
    };

    const order = await razorpay.orders.create(orderOptions);

    await Payment.create({
        bookingId,
        userId: req.user._id,
        razorpayOrderId: order.id,
        amount: additionalAmount,
        currency: 'INR',
        status: 'created',
        receipt: order.receipt,
        notes: order.notes,
    });

    booking.extensionRequest.paymentOrderId = order.id;
    booking.extensionRequest.paymentStatus = 'pending';
    await booking.save();

    sendSuccess(res, 200, 'Extension payment order created', {
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
        keyId: process.env.RAZORPAY_KEY_ID,
        prefill: {
            name: booking.userId.name,
            email: booking.userId.email,
            contact: booking.userId.phone,
        },
    });
});

// ------- VERIFY PAYMENT (After Razorpay callback) -------
exports.verifyPayment = catchAsync(async (req, res, next) => {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

    // Validate signature
    const expectedSignature = crypto
        .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
        .update(`${razorpay_order_id}|${razorpay_payment_id}`)
        .digest('hex');

    if (expectedSignature !== razorpay_signature) {
        return next(new AppError('Payment verification failed. Invalid signature.', 400));
    }

    // Update payment record
    const payment = await Payment.findOneAndUpdate(
        { razorpayOrderId: razorpay_order_id },
        {
            razorpayPaymentId: razorpay_payment_id,
            razorpaySignature: razorpay_signature,
            status: 'paid',
        },
        { new: true }
    );

    if (!payment) {
        return next(new AppError('Payment record not found', 404));
    }

    const paymentType = payment?.notes?.paymentType || 'booking_initial';

    if (paymentType === 'extension_topup') {
        const booking = await Booking.findById(payment.bookingId)
            .populate('userId', 'name email')
            .populate('renterId', 'name email')
            .populate('vehicleId', 'vehicleName brand');
        if (!booking) {
            return next(new AppError('Booking not found for extension payment', 404));
        }

        booking.extensionRequest = booking.extensionRequest || {};
        booking.extensionRequest.paymentStatus = 'paid';
        booking.extensionRequest.paymentId = razorpay_payment_id;
        booking.extensionRequest.paymentPaidAt = new Date();
        booking.payout = booking.payout || {};
        if (!booking.payout.status || booking.payout.status === 'not_eligible') {
            booking.payout.status = 'held';
        }
        await booking.save();

        const vehicleName = booking.vehicleId?.vehicleName
            ? `${booking.vehicleId.brand || ''} ${booking.vehicleId.vehicleName}`.trim()
            : 'your vehicle';

        if (booking.userId?.email) {
            sendExtensionTopupReceiptEmail({
                to: booking.userId.email,
                name: booking.userId.name,
                vehicleName,
                bookingId: booking._id,
                oldEndDate: booking.extensionRequest?.previousEndDate || booking.endDate,
                newEndDate: booking.extensionRequest?.requestedEndDate || booking.endDate,
                additionalAmount: booking.extensionRequest?.additionalAmount || payment.amount,
                paidAt: booking.extensionRequest.paymentPaidAt,
                role: 'buyer',
            }).catch(() => { });
        }

        if (booking.renterId?.email) {
            sendExtensionTopupReceiptEmail({
                to: booking.renterId.email,
                name: booking.renterId.name,
                vehicleName,
                bookingId: booking._id,
                oldEndDate: booking.extensionRequest?.previousEndDate || booking.endDate,
                newEndDate: booking.extensionRequest?.requestedEndDate || booking.endDate,
                additionalAmount: booking.extensionRequest?.additionalAmount || payment.amount,
                paidAt: booking.extensionRequest.paymentPaidAt,
                role: 'renter',
            }).catch(() => { });
        }

        return sendSuccess(res, 200, 'Extension payment successful.', { booking, payment });
    }

    // Update booking payment status & confirm booking; clear hold deadline
    const booking = await Booking.findByIdAndUpdate(
        payment.bookingId,
        {
            paymentStatus: 'paid',
            bookingStatus: 'approved',
            paymentDeadline: null,
            payout: {
                status: 'held',
                releasedAmount: 0,
                releasedAt: null,
                releasedBy: null,
                releaseNote: '',
            },
        },
        { new: true }
    )
        .populate('vehicleId')
        .populate('userId')
        .populate('renterId', 'name email phone');

    // Block vehicle dates
    await require('../models/Vehicle').findByIdAndUpdate(booking.vehicleId._id, {
        $push: {
            availabilityDates: {
                startDate: booking.startDate,
                endDate: booking.endDate,
                bookingId: booking._id,
            },
        },
    });

    // Send confirmation email to buyer
    sendBookingConfirmationEmail({
        to: booking.userId.email,
        name: booking.userId.name,
        vehicleName: booking.vehicleId.vehicleName,
        startDate: booking.startDate,
        endDate: booking.endDate,
        totalAmount: booking.totalAmount,
        bookingId: booking._id,
        pickupAddress: booking.pickupLocation?.address,
        renterName: booking.renterId?.name,
        renterPhone: booking.renterId?.phone,
    }).catch(() => { });

    // Send booking alert email to renter
    if (booking.renterId?.email) {
        sendRenterBookingConfirmedEmail({
            to: booking.renterId.email,
            renterName: booking.renterId.name,
            buyerName: booking.userId.name,
            buyerPhone: booking.userId.phone,
            buyerEmail: booking.userId.email,
            vehicleName: booking.vehicleId.vehicleName,
            startDate: booking.startDate,
            endDate: booking.endDate,
            totalAmount: booking.totalAmount,
            baseAmount: booking.baseAmount,
            pickupAddress: booking.pickupLocation?.address,
            bookingId: booking._id,
        }).catch(() => { });
    }

    sendSuccess(res, 200, 'Payment successful! Booking confirmed.', { booking, payment });
});

// ------- GET PAYMENT BY BOOKING -------
exports.getPaymentByBooking = catchAsync(async (req, res, next) => {
    const payment = await Payment.findOne({ bookingId: req.params.bookingId });
    if (!payment) return next(new AppError('Payment not found', 404));
    sendSuccess(res, 200, 'Payment details', { payment });
});

// ------- REFUND PAYMENT (Admin) -------
exports.refundPayment = catchAsync(async (req, res, next) => {
    const { paymentId } = req.params;
    const { amount } = req.body;

    const payment = await Payment.findById(paymentId);
    if (!payment) return next(new AppError('Payment not found', 404));
    if (payment.status !== 'paid') return next(new AppError('Only paid payments can be refunded', 400));

    const booking = await Booking.findById(payment.bookingId);
    if (!booking) return next(new AppError('Booking not found for this payment', 404));
    if (booking.payout?.status === 'released') {
        return next(new AppError('Cannot refund after renter payout is released', 400));
    }

    const refundAmount = amount || payment.amount;
    const refund = await razorpay.payments.refund(payment.razorpayPaymentId, {
        amount: Math.round(refundAmount * 100), // paise
    });

    payment.status = 'refunded';
    payment.refundId = refund.id;
    payment.refundAmount = refundAmount;
    payment.refundedAt = new Date();
    await payment.save();

    booking.paymentStatus = 'refunded';
    booking.payout = booking.payout || {};
    booking.payout.status = 'not_eligible';
    booking.payout.releasedAmount = 0;
    booking.payout.releasedAt = null;
    booking.payout.releasedBy = null;
    booking.payout.releaseNote = '';
    await booking.save();

    sendSuccess(res, 200, 'Refund initiated successfully', { refund, payment });
});
