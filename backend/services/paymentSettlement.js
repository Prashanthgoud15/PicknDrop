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
    if (!payment.razorpayPaymentId) {
        throw new Error('Captured payment ID is missing');
    }

    const amountToRefund = refundAmount !== undefined && refundAmount !== null
        ? Number(refundAmount)
        : payment.amount;

    const refund = await razorpay.payments.refund(payment.razorpayPaymentId, {
        amount: Math.round(amountToRefund * 100),
    });

    payment.status = 'refunded';
    payment.refundId = refund.id;
    payment.refundAmount = amountToRefund;
    payment.refundedAt = new Date();
    await payment.save();

    return refund;
};

module.exports = {
    findCapturedBookingPayment,
    refundCapturedPayment,
};