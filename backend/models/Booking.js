const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        vehicleId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Vehicle',
            required: true,
        },
        renterId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        startDate: {
            type: Date,
            required: [true, 'Start date is required'],
        },
        endDate: {
            type: Date,
            required: [true, 'End date is required'],
        },
        startTime: {
            type: String, // "09:00"
        },
        endTime: {
            type: String,
        },
        pickupLocation: {
            address: String,
            coordinates: [Number], // [lng, lat]
        },
        dropLocation: {
            address: String,
            coordinates: [Number],
        },
        totalHours: {
            type: Number,
        },
        totalDays: {
            type: Number,
        },
        baseAmount: {
            type: Number,
            required: true,
        },
        platformFee: {
            type: Number,
            default: 0,
        },
        totalAmount: {
            type: Number,
            required: true,
        },
        // Late return fine
        returnedAt: Date,
        lateFineAmount: {
            type: Number,
            default: 0,
        },
        finalAmount: {
            type: Number,
        },
        returnRequest: {
            status: {
                type: String,
                enum: ['none', 'pending', 'confirmed', 'rejected'],
                default: 'none',
            },
            requestedBy: {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'User',
            },
            requestedAt: Date,
            message: String,
            confirmedBy: {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'User',
            },
            confirmedAt: Date,
        },
        bookingStatus: {
            type: String,
            enum: ['pending', 'approved', 'rejected', 'cancelled', 'active', 'overdue', 'completed', 'disputed'],
            default: 'pending',
        },
        paymentStatus: {
            type: String,
            enum: ['pending', 'paid', 'partially_refunded', 'refunded', 'failed'],
            default: 'pending',
        },
        cancellationReason: String,
        cancelledBy: {
            type: String,
            enum: ['buyer', 'renter', 'admin', 'system'],
        },
        cancelledAt: Date,
        notes: String,
        extensionRequest: {
            status: {
                type: String,
                enum: ['none', 'pending', 'approved', 'rejected'],
                default: 'none',
            },
            requestedEndDate: Date,
            previousEndDate: Date,
            reason: String,
            requestedBy: {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'User',
            },
            requestedAt: Date,
            reviewedAt: Date,
            reviewerNote: String,
            additionalAmount: {
                type: Number,
                default: 0,
            },
            paymentStatus: {
                type: String,
                enum: ['not_required', 'pending', 'paid'],
                default: 'not_required',
            },
            paymentOrderId: String,
            paymentId: String,
            paymentPaidAt: Date,
        },
        overdueState: {
            firstMarkedOverdueAt: Date,
            lastEscalationAt: Date,
            escalationLevel: {
                type: Number,
                default: 0,
            },
        },
        dispute: {
            isDisputed: {
                type: Boolean,
                default: false,
            },
            raisedBy: {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'User',
            },
            raisedAt: Date,
            reason: String,
            resolutionNote: String,
            resolvedAt: Date,
            resolvedBy: {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'User',
            },
        },
        payout: {
            status: {
                type: String,
                enum: ['not_eligible', 'held', 'released'],
                default: 'not_eligible',
            },
            releasedAmount: {
                type: Number,
                default: 0,
            },
            releasedAt: Date,
            releasedBy: {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'User',
            },
            releaseNote: String,
        },
        hasReviewed: {
            type: Boolean,
            default: false,
        },
        // Payment hold: set to now+10min on creation; cleared after payment
        // MongoDB TTL index auto-deletes the expired pending booking document
        paymentDeadline: {
            type: Date,
            default: null,
        },
    },
    { timestamps: true }
);

bookingSchema.index({ userId: 1, bookingStatus: 1 });
bookingSchema.index({ vehicleId: 1, bookingStatus: 1 });
bookingSchema.index({ renterId: 1, bookingStatus: 1 });
// TTL index: MongoDB auto-removes a booking document once paymentDeadline passes
// (only fires when paymentDeadline is set — cleared to null after successful payment)
bookingSchema.index({ paymentDeadline: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model('Booking', bookingSchema);
