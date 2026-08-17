const Razorpay = require('razorpay');
const Payment = require('../models/Payment');

const razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
});

const findCapturedBookingPayment = async (bookingId) => {
    return Payment.findOne({
        bookingId,
        status: 'paid',
    }).sort({ createdAt: 1 });
};

const refundCapturedPayment = async (payment, refundAmount) => {
    if (!payment) {
        throw new Error('Payment not found');
    }
    if (payment.status === 'refunded') {
        throw new Error('Payment is already fully refunded');
    }
    if (!payment.razorpayPaymentId) {
        throw new Error('Captured payment ID is missing');
    }

    const amountToRefund = refundAmount !== undefined && refundAmount !== null
        ? Number(refundAmount)
        : payment.amount;

    // Prevent refunding more than original amount
    const alreadyRefunded = payment.refundAmount || 0;
    if (amountToRefund + alreadyRefunded > payment.amount) {
        throw new Error('Refund amount exceeds payment amount');
    }

    const refund = await razorpay.payments.refund(payment.razorpayPaymentId, {
        amount: Math.round(amountToRefund * 100),
    });

    const totalRefunded = alreadyRefunded + amountToRefund;
    payment.status = totalRefunded >= payment.amount ? 'refunded' : 'partially_refunded';
    payment.refundId = refund.id;
    payment.refundAmount = totalRefunded;
    payment.refundedAt = new Date();
    await payment.save();

    return refund;
};

module.exports = {
    findCapturedBookingPayment,
    refundCapturedPayment,
};