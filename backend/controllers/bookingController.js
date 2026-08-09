const Booking = require('../models/Booking');
const Vehicle = require('../models/Vehicle');
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/apiResponse');
const { sendBookingConfirmationEmail, sendBookingStatusEmail, sendRenterCancellationEmail, sendReturnRequestEmail, sendBookingCompletedEmail } = require('../services/emailService');
const { getPlatformCommissionRate } = require('../services/platformSettings');
const { findCapturedBookingPayment, refundCapturedPayment } = require('../services/paymentSettlement');

const calculateLateFine = ({ actualReturn, scheduledEnd, pricePerHour = 0, pricePerDay = 0 }) => {
    const graceMinutes = Math.max(0, parseInt(process.env.LATE_RETURN_GRACE_MINUTES || '15', 10));
    const lateMultiplier = Math.max(1, parseFloat(process.env.LATE_RETURN_MULTIPLIER || '1.5'));
    const dailyCapMultiplier = Math.max(0.5, parseFloat(process.env.LATE_RETURN_DAILY_CAP_MULTIPLIER || '1.0'));

    const delayMs = actualReturn - scheduledEnd - graceMinutes * 60 * 1000;
    if (delayMs <= 0) {
        return { lateHours: 0, lateFineAmount: 0, graceMinutes };
    }

    const lateHours = Math.ceil(delayMs / (1000 * 60 * 60));
    const hourlyRate = (pricePerHour || 100) * lateMultiplier;
    const rawFine = lateHours * hourlyRate;

    if (!pricePerDay || pricePerDay <= 0) {
        return { lateHours, lateFineAmount: Math.round(rawFine), graceMinutes };
    }

    const lateDays = Math.ceil(lateHours / 24);
    const cappedFine = Math.min(rawFine, lateDays * pricePerDay * dailyCapMultiplier);
    return { lateHours, lateFineAmount: Math.round(cappedFine), graceMinutes };
};

const calculateBookingAmounts = ({ startDate, endDate, pricePerHour = 0, pricePerDay = 0, commissionRate = 0.1 }) => {
    const hours = Math.ceil((endDate - startDate) / (1000 * 60 * 60));
    const days = Math.ceil(hours / 24);
    const baseAmount = (days >= 1 && pricePerDay) ? days * pricePerDay : hours * pricePerHour;
    const platformFee = Math.round(baseAmount * commissionRate);
    const totalAmount = baseAmount + platformFee;

    return {
        hours,
        days,
        baseAmount,
        platformFee,
        totalAmount,
    };
};

// ------- CREATE BOOKING -------
exports.createBooking = catchAsync(async (req, res, next) => {
    const {
        vehicleId, startDate, endDate, startTime, endTime,
        pickupAddress, pickupLng, pickupLat, dropAddress, dropLng, dropLat,
    } = req.body;

    // 1. Check vehicle exists & is approved
    const vehicle = await Vehicle.findById(vehicleId);
    if (!vehicle) return next(new AppError('Vehicle not found', 404));
    if (!vehicle.isApproved || !vehicle.isActive) {
        return next(new AppError('This vehicle is currently unavailable for booking', 400));
    }

    // Prevent unverified buyers from booking
    if (!req.user.isVerified) {
        return next(new AppError('Please complete identity verification (KYC) before booking.', 403));
    }

    // Prevent renter from booking their own vehicle
    if (vehicle.ownerId.toString() === req.user._id.toString()) {
        return next(new AppError('You cannot book your own vehicle', 400));
    }

    const commissionRate = await getPlatformCommissionRate();

    const qStart = new Date(startDate);
    const qEnd = new Date(endDate);

    // Normalize: start = beginning of day, end = end of day (supports same-day bookings)
    qStart.setHours(0, 0, 0, 0);
    if (qEnd.getHours() === 0 && qEnd.getMinutes() === 0) {
        qEnd.setHours(23, 59, 59, 999);
    }

    // Reject only if return date is strictly before pickup date
    const startDay = new Date(qStart); startDay.setHours(0, 0, 0, 0);
    const endDay = new Date(qEnd); endDay.setHours(0, 0, 0, 0);

    if (endDay < startDay) {
        return next(new AppError('Return date cannot be before pickup date', 400));
    }

    // 2. Check for already booked dates (conflict check)
    const conflict = vehicle.availabilityDates.some((booking) => {
        return (
            (qStart >= booking.startDate && qStart < booking.endDate) ||
            (qEnd > booking.startDate && qEnd <= booking.endDate) ||
            (qStart <= booking.startDate && qEnd >= booking.endDate)
        );
    });

    if (conflict) {
        return next(new AppError('Vehicle is already booked for the selected dates. Please choose different dates.', 409));
    }

    // 2b. Check active payment holds by other users (pending bookings within their 10-min window)
    const activeHold = await Booking.findOne({
        vehicleId,
        bookingStatus: 'pending',
        paymentStatus: 'pending',
        paymentDeadline: { $gt: new Date() },
        startDate: { $lt: qEnd },
        endDate: { $gt: qStart },
        userId: { $ne: req.user._id },
    });
    if (activeHold) {
        const minsLeft = Math.max(1, Math.ceil((new Date(activeHold.paymentDeadline) - Date.now()) / 60000));
        return next(new AppError(
            `This vehicle is temporarily reserved by another user. Please try again in ~${minsLeft} minute(s).`, 409
        ));
    }

    // 3. Calculate price
    const hours = Math.ceil((qEnd - qStart) / (1000 * 60 * 60));
    const days = Math.ceil(hours / 24);
    let baseAmount;

    if (days >= 1 && vehicle.pricePerDay) {
        baseAmount = days * vehicle.pricePerDay;
    } else {
        baseAmount = hours * vehicle.pricePerHour;
    }

    const platformFee = Math.round(baseAmount * commissionRate);
    const totalAmount = baseAmount + platformFee;

    // 4. Create booking with a 10-minute payment window
    const paymentDeadline = new Date(Date.now() + 10 * 60 * 1000);
    const booking = await Booking.create({
        userId: req.user._id,
        vehicleId,
        renterId: vehicle.ownerId,
        startDate: qStart,
        endDate: qEnd,
        startTime,
        endTime,
        totalHours: hours,
        totalDays: days,
        pickupLocation: {
            address: pickupAddress,
            coordinates: [parseFloat(pickupLng), parseFloat(pickupLat)],
        },
        dropLocation: {
            address: dropAddress,
            coordinates: [parseFloat(dropLng), parseFloat(dropLat)],
        },
        baseAmount,
        platformFee,
        totalAmount,
        finalAmount: totalAmount,
        bookingStatus: 'pending',
        paymentStatus: 'pending',
        paymentDeadline,
    });

    sendSuccess(res, 201, 'Booking created. Please complete payment to confirm.', { booking });
});

// ------- GET MY BOOKINGS (Buyer) -------
exports.getMyBookings = catchAsync(async (req, res, next) => {
    const { status, page = 1, limit = 10 } = req.query;
    const filter = { userId: req.user._id };
    if (status) filter.bookingStatus = status;

    const total = await Booking.countDocuments(filter);
    const bookings = await Booking.find(filter)
        .populate('vehicleId', 'vehicleName brand images pricePerHour pricePerDay type fuelType location')
        .populate('renterId', 'name phone')
        .sort('-createdAt')
        .skip((parseInt(page) - 1) * parseInt(limit))
        .limit(parseInt(limit));

    sendSuccess(res, 200, 'Your bookings', bookings, {
        total, page: parseInt(page), pages: Math.ceil(total / parseInt(limit)),
    });
});

// ------- GET RENTER BOOKING REQUESTS -------
exports.getRenterBookings = catchAsync(async (req, res, next) => {
    const { status, page = 1, limit = 10 } = req.query;
    const filter = { renterId: req.user._id };
    if (status) filter.bookingStatus = status;

    const total = await Booking.countDocuments(filter);
    const bookings = await Booking.find(filter)
        .populate('userId', 'name email phone profileImage')
        .populate('vehicleId', 'vehicleName brand images')
        .sort('-createdAt')
        .skip((parseInt(page) - 1) * parseInt(limit))
        .limit(parseInt(limit));

    sendSuccess(res, 200, 'Booking requests', bookings, {
        total, page: parseInt(page), pages: Math.ceil(total / parseInt(limit)),
    });
});

// ------- UPDATE BOOKING STATUS (Renter: approve/reject) -------
exports.updateBookingStatus = catchAsync(async (req, res, next) => {
    const { status } = req.body;
    const booking = await Booking.findById(req.params.id).populate('vehicleId').populate('userId');

    if (!booking) return next(new AppError('Booking not found', 404));

    // Only renter of this vehicle or admin can update
    if (
        booking.renterId.toString() !== req.user._id.toString() &&
        req.user.role !== 'admin'
    ) {
        return next(new AppError('Unauthorized', 403));
    }

    if (!['approved', 'rejected', 'active'].includes(status)) {
        return next(new AppError('Invalid status. Use approved, rejected, or active', 400));
    }

    if (status !== 'rejected' && booking.paymentStatus !== 'paid') {
        return next(new AppError('Payment must be completed before updating the booking status.', 400));
    }

    // Already finalized
    if (['cancelled', 'completed'].includes(booking.bookingStatus)) {
        return next(new AppError('Cannot update a finalized booking', 400));
    }

    booking.bookingStatus = status;

    // NOTE: availabilityDates are only pushed by verifyPayment (after confirmed online payment).
    // Manual approval does NOT block dates — payment confirmation is the source of truth.
    // This prevents double-blocking if both manual-approve and payment-verify fire.

    await booking.save();

    // Send email notification
    sendBookingStatusEmail({
        to: booking.userId.email,
        name: booking.userId.name,
        status,
        vehicleName: booking.vehicleId.vehicleName,
        bookingId: booking._id,
    }).catch(() => { });

    sendSuccess(res, 200, `Booking ${status} successfully`, { booking });
});

// ------- CANCEL BOOKING (Buyer) -------
exports.cancelBooking = catchAsync(async (req, res, next) => {
    const { reason } = req.body;
    const booking = await Booking.findById(req.params.id)
        .populate('vehicleId')
        .populate('userId')
        .populate('renterId', 'name email');

    if (!booking) return next(new AppError('Booking not found', 404));

    if (booking.userId._id.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
        return next(new AppError('Unauthorized', 403));
    }

    if (['cancelled', 'completed'].includes(booking.bookingStatus)) {
        return next(new AppError('This booking is already finalized', 400));
    }

    let refundedPayment = null;
    if (booking.paymentStatus === 'paid') {
        const payment = await findCapturedBookingPayment(booking._id);
        if (!payment) {
            return next(new AppError('Paid booking payment record was not found', 404));
        }
        await refundCapturedPayment(payment);
        refundedPayment = payment;
    }

    // Save old status BEFORE mutating, so we can check if dates need unblocking
    const wasApproved = ['approved', 'active'].includes(booking.bookingStatus);

    booking.bookingStatus = 'cancelled';
    booking.cancellationReason = reason;
    booking.cancelledBy = req.user.role;
    booking.cancelledAt = new Date();
    if (refundedPayment) {
        booking.paymentStatus = 'refunded';
        booking.payout = booking.payout || {};
        booking.payout.status = 'not_eligible';
        booking.payout.releasedAmount = 0;
        booking.payout.releasedAt = null;
        booking.payout.releasedBy = null;
        booking.payout.releaseNote = '';
    }

    // Remove blocked dates from vehicle if booking was already approved
    if (wasApproved) {
        await Vehicle.findByIdAndUpdate(booking.vehicleId._id, {
            $pull: { availabilityDates: { bookingId: booking._id } },
        });
    }

    await booking.save();

    // Notify renter if the booking was already paid/confirmed
    if (wasApproved && booking.renterId?.email) {
        sendRenterCancellationEmail({
            to: booking.renterId.email,
            renterName: booking.renterId.name,
            buyerName: booking.userId.name,
            vehicleName: booking.vehicleId.vehicleName,
            startDate: booking.startDate,
            endDate: booking.endDate,
            reason: reason || 'No reason provided',
            bookingId: booking._id,
        }).catch(() => { });
    }

    sendSuccess(res, 200, 'Booking cancelled', { booking });
});

// ------- REQUEST EXTENSION (Buyer) -------
exports.requestExtension = catchAsync(async (req, res, next) => {
    const { requestedEndDate, reason } = req.body;

    const booking = await Booking.findById(req.params.id)
        .populate('vehicleId', 'pricePerHour pricePerDay availabilityDates');

    if (!booking) return next(new AppError('Booking not found', 404));
    if (booking.userId.toString() !== req.user._id.toString()) {
        return next(new AppError('Unauthorized', 403));
    }
    if (!['approved', 'active', 'overdue'].includes(booking.bookingStatus)) {
        return next(new AppError('Extension can be requested only for approved/active/overdue bookings', 400));
    }
    if (booking.paymentStatus !== 'paid') {
        return next(new AppError('Only paid bookings can be extended', 400));
    }

    const newEnd = new Date(requestedEndDate);
    if (Number.isNaN(newEnd.getTime())) {
        return next(new AppError('Invalid requestedEndDate', 400));
    }
    if (newEnd.getHours() === 0 && newEnd.getMinutes() === 0 && newEnd.getSeconds() === 0) {
        newEnd.setHours(23, 59, 59, 999);
    }
    if (newEnd <= booking.endDate) {
        return next(new AppError('Requested return date must be later than current return date', 400));
    }

    const extensionWindowStart = new Date(booking.endDate);
    const hasConflict = (booking.vehicleId?.availabilityDates || []).some((slot) => {
        if (!slot?.bookingId || slot.bookingId.toString() === booking._id.toString()) return false;
        return extensionWindowStart < slot.endDate && newEnd > slot.startDate;
    });
    if (hasConflict) {
        return next(new AppError('Vehicle is not available for requested extension period', 409));
    }

    const activeHold = await Booking.findOne({
        _id: { $ne: booking._id },
        vehicleId: booking.vehicleId._id,
        bookingStatus: 'pending',
        paymentStatus: 'pending',
        paymentDeadline: { $gt: new Date() },
        startDate: { $lt: newEnd },
        endDate: { $gt: extensionWindowStart },
    }).select('_id');
    if (activeHold) {
        return next(new AppError('Another user is currently holding overlapping dates. Please try again shortly.', 409));
    }

    booking.extensionRequest = {
        status: 'pending',
        requestedEndDate: newEnd,
        previousEndDate: booking.endDate,
        reason: reason || 'No reason provided',
        requestedBy: req.user._id,
        requestedAt: new Date(),
        reviewedAt: null,
        reviewerNote: '',
        additionalAmount: 0,
        paymentStatus: 'not_required',
        paymentOrderId: '',
        paymentId: '',
        paymentPaidAt: null,
    };

    await booking.save();
    sendSuccess(res, 200, 'Extension request sent to renter', { booking });
});

// ------- REQUEST RETURN / TRIP FINISHED (Buyer) -------
exports.requestReturn = catchAsync(async (req, res, next) => {
    const { message } = req.body || {};
    const booking = await Booking.findById(req.params.id)
        .populate('renterId', 'name email')
        .populate('userId', 'name email')
        .populate('vehicleId', 'vehicleName brand');

    if (!booking) return next(new AppError('Booking not found', 404));
    const buyerId = booking.userId?._id ? booking.userId._id.toString() : booking.userId.toString();
    if (buyerId !== req.user._id.toString()) {
        return next(new AppError('Unauthorized', 403));
    }
    if (!['active', 'overdue'].includes(booking.bookingStatus)) {
        return next(new AppError('You can mark return only when the trip is active or overdue', 400));
    }
    if (booking.returnRequest?.status === 'pending') {
        return next(new AppError('Return request already sent. Waiting for owner confirmation.', 400));
    }
    if (booking.bookingStatus === 'completed') {
        return next(new AppError('This booking is already completed', 400));
    }

    booking.returnRequest = {
        status: 'pending',
        requestedBy: req.user._id,
        requestedAt: new Date(),
        message: message || 'Trip finished. Please inspect and confirm the return.',
    };

    await booking.save();

    if (booking.renterId?.email) {
        sendReturnRequestEmail({
            to: booking.renterId.email,
            renterName: booking.renterId.name,
            buyerName: booking.userId?.name,
            vehicleName: booking.vehicleId?.vehicleName
                ? `${booking.vehicleId.brand || ''} ${booking.vehicleId.vehicleName}`.trim()
                : 'your vehicle',
            bookingId: booking._id,
            requestedAt: booking.returnRequest.requestedAt,
            message: booking.returnRequest.message,
        }).catch(() => { });
    }

    sendSuccess(res, 200, 'Return request sent to owner', { booking });
});

// ------- RESPOND EXTENSION REQUEST (Renter/Admin) -------
exports.respondExtensionRequest = catchAsync(async (req, res, next) => {
    const { action, reviewerNote } = req.body; // action: approve | reject

    if (!['approve', 'reject'].includes(action)) {
        return next(new AppError('Invalid action. Use approve or reject', 400));
    }

    const booking = await Booking.findById(req.params.id)
        .populate('vehicleId', 'pricePerHour pricePerDay availabilityDates');

    if (!booking) return next(new AppError('Booking not found', 404));
    if (booking.renterId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
        return next(new AppError('Unauthorized', 403));
    }
    if (booking.extensionRequest?.status !== 'pending') {
        return next(new AppError('No pending extension request for this booking', 400));
    }

    if (action === 'reject') {
        booking.extensionRequest.status = 'rejected';
        booking.extensionRequest.reviewedAt = new Date();
        booking.extensionRequest.reviewerNote = reviewerNote || 'Rejected by renter';
        booking.extensionRequest.paymentStatus = 'not_required';
        booking.extensionRequest.paymentOrderId = '';
        booking.extensionRequest.paymentId = '';
        booking.extensionRequest.paymentPaidAt = null;
        await booking.save();
        return sendSuccess(res, 200, 'Extension request rejected', { booking });
    }

    const newEnd = new Date(booking.extensionRequest.requestedEndDate);
    if (newEnd <= booking.endDate) {
        return next(new AppError('Requested end date is invalid for approval', 400));
    }

    const extensionWindowStart = new Date(booking.endDate);
    const hasConflict = (booking.vehicleId?.availabilityDates || []).some((slot) => {
        if (!slot?.bookingId || slot.bookingId.toString() === booking._id.toString()) return false;
        return extensionWindowStart < slot.endDate && newEnd > slot.startDate;
    });
    if (hasConflict) {
        return next(new AppError('Cannot approve extension because dates are no longer available', 409));
    }

    const oldTotal = booking.totalAmount;
    const priorEndDate = booking.endDate;
    const commissionRate = await getPlatformCommissionRate();
    const amounts = calculateBookingAmounts({
        startDate: booking.startDate,
        endDate: newEnd,
        pricePerHour: booking.vehicleId?.pricePerHour,
        pricePerDay: booking.vehicleId?.pricePerDay,
        commissionRate,
    });

    booking.endDate = newEnd;
    booking.totalHours = amounts.hours;
    booking.totalDays = amounts.days;
    booking.baseAmount = amounts.baseAmount;
    booking.platformFee = amounts.platformFee;
    booking.totalAmount = amounts.totalAmount;
    booking.finalAmount = booking.totalAmount + (booking.lateFineAmount || 0);

    booking.extensionRequest.status = 'approved';
    booking.extensionRequest.reviewedAt = new Date();
    booking.extensionRequest.reviewerNote = reviewerNote || 'Approved by renter';
    booking.extensionRequest.previousEndDate = booking.extensionRequest.previousEndDate || priorEndDate;
    booking.extensionRequest.additionalAmount = Math.max(0, amounts.totalAmount - oldTotal);
    booking.extensionRequest.paymentStatus = booking.extensionRequest.additionalAmount > 0 ? 'pending' : 'not_required';
    booking.extensionRequest.paymentOrderId = '';
    booking.extensionRequest.paymentId = '';
    booking.extensionRequest.paymentPaidAt = null;

    if (booking.bookingStatus === 'overdue' && newEnd > new Date()) {
        booking.bookingStatus = 'active';
    }

    await booking.save();

    const vehicleUpdate = await Vehicle.updateOne(
        { _id: booking.vehicleId._id, 'availabilityDates.bookingId': booking._id },
        { $set: { 'availabilityDates.$[slot].endDate': newEnd } },
        { arrayFilters: [{ 'slot.bookingId': booking._id }] }
    );

    if (!vehicleUpdate.modifiedCount) {
        await Vehicle.findByIdAndUpdate(booking.vehicleId._id, {
            $push: {
                availabilityDates: {
                    startDate: booking.startDate,
                    endDate: newEnd,
                    bookingId: booking._id,
                },
            },
        });
    }

    sendSuccess(res, 200, 'Extension request approved', { booking });
});

// ------- RAISE DISPUTE (Buyer/Renter/Admin) -------
exports.raiseDispute = catchAsync(async (req, res, next) => {
    const { reason } = req.body;
    const booking = await Booking.findById(req.params.id);

    if (!booking) return next(new AppError('Booking not found', 404));

    const isBuyer = booking.userId.toString() === req.user._id.toString();
    const isRenter = booking.renterId.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';
    if (!isBuyer && !isRenter && !isAdmin) {
        return next(new AppError('Unauthorized', 403));
    }

    booking.bookingStatus = 'disputed';
    booking.dispute = booking.dispute || {};
    booking.dispute.isDisputed = true;
    booking.dispute.raisedBy = req.user._id;
    booking.dispute.raisedAt = new Date();
    booking.dispute.reason = reason || 'Dispute raised by user';
    booking.dispute.resolutionNote = '';
    booking.dispute.resolvedAt = null;
    booking.dispute.resolvedBy = null;

    await booking.save();
    sendSuccess(res, 200, 'Dispute raised successfully', { booking });
});

// ------- RESOLVE DISPUTE (Admin) -------
exports.resolveDispute = catchAsync(async (req, res, next) => {
    const { resolutionNote, finalStatus = 'completed' } = req.body;
    if (!['completed', 'cancelled', 'active', 'overdue'].includes(finalStatus)) {
        return next(new AppError('Invalid finalStatus for dispute resolution', 400));
    }

    const booking = await Booking.findById(req.params.id);
    if (!booking) return next(new AppError('Booking not found', 404));
    if (!booking.dispute?.isDisputed && booking.bookingStatus !== 'disputed') {
        return next(new AppError('Booking is not in disputed state', 400));
    }

    booking.bookingStatus = finalStatus;
    booking.dispute.isDisputed = false;
    booking.dispute.resolutionNote = resolutionNote || 'Resolved by admin';
    booking.dispute.resolvedAt = new Date();
    booking.dispute.resolvedBy = req.user._id;

    await booking.save();
    sendSuccess(res, 200, 'Dispute resolved successfully', { booking });
});

// ------- MARK BOOKING COMPLETED -------
exports.completeBooking = catchAsync(async (req, res, next) => {
    const { returnedAt } = req.body || {};
    const booking = await Booking.findById(req.params.id)
        .populate('renterId', 'name email')
        .populate('userId', 'name email')
        .populate('vehicleId', 'vehicleName brand pricePerHour pricePerDay');

    if (!booking) return next(new AppError('Booking not found', 404));
    if (!booking.renterId) {
        return next(new AppError('Booking is missing renter information', 400));
    }
    const renterId = booking.renterId?._id ? booking.renterId._id.toString() : booking.renterId.toString();
    if (renterId !== req.user._id.toString()) {
        return next(new AppError('Only the renter can mark booking as completed', 403));
    }
    if (!['approved', 'confirmed', 'active', 'overdue'].includes(booking.bookingStatus)) {
        return next(new AppError(`Cannot complete a booking with status: "${booking.bookingStatus}". Must be approved first.`, 400));
    }
    if (booking.paymentStatus !== 'paid') {
        return next(new AppError('Only paid bookings can be completed', 400));
    }
    
    // Check if return request has been marked pending by buyer (unless admin)
    const returnStatus = booking.returnRequest?.status || 'none';
    if (returnStatus !== 'pending' && returnStatus !== 'confirmed' && req.user.role !== 'admin') {
        return next(new AppError('Buyer must tap "Mark Ride as Finished" before the owner can complete this booking.', 400));
    }
    if (
        booking.extensionRequest?.status === 'approved' &&
        booking.extensionRequest.additionalAmount > 0 &&
        booking.extensionRequest.paymentStatus !== 'paid'
    ) {
        return next(new AppError('Extension fee payment is pending. Complete extension payment before closing booking.', 400));
    }

    const actualReturn = returnedAt ? new Date(returnedAt) : new Date();
    booking.returnedAt = actualReturn;
    booking.bookingStatus = 'completed';
    booking.returnRequest = {
        ...(booking.returnRequest || {}),
        status: 'confirmed',
        confirmedBy: req.user._id,
        confirmedAt: new Date(),
    };

    // Calculate late fine using grace period + configurable multiplier + daily cap.
    if (actualReturn > booking.endDate) {
        const { lateFineAmount } = calculateLateFine({
            actualReturn,
            scheduledEnd: booking.endDate,
            pricePerHour: booking.vehicleId?.pricePerHour,
            pricePerDay: booking.vehicleId?.pricePerDay,
        });
        booking.lateFineAmount = lateFineAmount;
        booking.finalAmount = booking.totalAmount + booking.lateFineAmount;
    }

    await booking.save();

    // Remove the booking's blocked dates from vehicle (frees it up for future bookings)
    const vehicleId = booking.vehicleId?._id || booking.vehicleId;
    if (vehicleId) {
        await Vehicle.findByIdAndUpdate(vehicleId, {
            $pull: { availabilityDates: { bookingId: booking._id } },
            $inc: { totalBookings: 1 },
        });
    }

    // Send completion email to buyer
    if (booking.userId?.email) {
        sendBookingCompletedEmail({
            to: booking.userId.email,
            name: booking.userId.name,
            vehicleName: booking.vehicleId?.vehicleName
                ? `${booking.vehicleId.brand || ''} ${booking.vehicleId.vehicleName}`.trim()
                : 'your vehicle',
            startDate: booking.startDate,
            endDate: booking.endDate,
            totalAmount: booking.totalAmount,
            bookingId: booking._id,
            returnedAt: actualReturn,
            lateFineAmount: booking.lateFineAmount || 0,
        }).catch(() => { });
    }

    sendSuccess(res, 200, 'Booking marked as completed', { booking });
});

// ------- RENTER EARNINGS SUMMARY -------
exports.getRenterEarnings = catchAsync(async (req, res, next) => {
    const [completedBookings, paidOpenBookings] = await Promise.all([
        Booking.find({
            renterId: req.user._id,
            bookingStatus: 'completed',
            paymentStatus: 'paid',
        }).populate('vehicleId', 'vehicleName brand images').sort('-createdAt'),
        Booking.find({
            renterId: req.user._id,
            bookingStatus: { $in: ['approved', 'active', 'overdue'] },
            paymentStatus: 'paid',
        }).select('baseAmount bookingStatus endDate startDate').sort('-createdAt'),
    ]);

    // Monthly earnings grouped
    const monthlyEarnings = {};
    let totalEarnings = 0;
    let heldCompletedEarnings = 0;

    completedBookings.forEach((b) => {
        const month = `${b.createdAt.getFullYear()}-${String(b.createdAt.getMonth() + 1).padStart(2, '0')}`;
        const payoutStatus = b.payout?.status || 'not_eligible';
        const renterShare = payoutStatus === 'released'
            ? (b.payout?.releasedAmount || b.baseAmount || 0)
            : (b.baseAmount || 0);

        if (payoutStatus === 'released') {
            monthlyEarnings[month] = (monthlyEarnings[month] || 0) + renterShare;
            totalEarnings += renterShare;
        } else {
            heldCompletedEarnings += renterShare;
        }
    });

    const pendingEarnings = paidOpenBookings.reduce((sum, b) => sum + (b.baseAmount || 0), 0);
    const activeCount = paidOpenBookings.filter((b) => b.bookingStatus === 'active').length;
    const approvedCount = paidOpenBookings.filter((b) => b.bookingStatus === 'approved').length;
    const overdueCount = paidOpenBookings.filter((b) => b.bookingStatus === 'overdue').length;

    // Format for chart
    const earningsChart = Object.entries(monthlyEarnings)
        .map(([month, amount]) => ({ month, amount }))
        .sort((a, b) => a.month.localeCompare(b.month))
        .slice(-12); // Last 12 months

    sendSuccess(res, 200, 'Earnings summary', {
        totalEarnings,
        releasedEarnings: totalEarnings,
        heldEarnings: heldCompletedEarnings,
        pendingEarnings,
        estimatedPayout: totalEarnings + heldCompletedEarnings + pendingEarnings,
        totalBookings: completedBookings.length,
        completedBookings: completedBookings.length,
        activeBookings: activeCount,
        approvedBookings: approvedCount,
        overdueBookings: overdueCount,
        earningsChart,
        recentBookings: completedBookings.slice(0, 5),
    });
});

// ------- VEHICLE HOLD STATUS (public) -------
// Returns whether a vehicle has an active payment hold from another user
exports.getVehicleHoldStatus = catchAsync(async (req, res, next) => {
    const { vehicleId } = req.params;

    const hold = await Booking.findOne({
        vehicleId,
        bookingStatus: 'pending',
        paymentStatus: 'pending',
        paymentDeadline: { $gt: new Date() },
    }).select('paymentDeadline userId').lean();

    if (!hold) {
        return sendSuccess(res, 200, 'Vehicle is available', { isHeld: false });
    }

    const minsLeft = Math.max(0, Math.ceil((new Date(hold.paymentDeadline) - Date.now()) / 60000));
    const secsLeft = Math.max(0, Math.ceil((new Date(hold.paymentDeadline) - Date.now()) / 1000));

    // If the requester is the one who holds it, tell them it's their own hold
    const isOwnHold = req.user && hold.userId.toString() === req.user._id.toString();

    sendSuccess(res, 200, 'Vehicle has active hold', {
        isHeld: true,
        isOwnHold,
        minsLeft,
        secsLeft,
        expiresAt: hold.paymentDeadline,
    });
});
