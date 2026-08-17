const request = require('supertest');
const app = require('../server');
const User = require('../models/User');
const Booking = require('../models/Booking');
const Payment = require('../models/Payment');
const jwt = require('jsonwebtoken');

jest.mock('razorpay', () => {
    return jest.fn().mockImplementation(() => ({
        payments: {
            refund: jest.fn().mockResolvedValue({ id: 'rfnd_test123' })
        }
    }));
});

describe('Admin Endpoints', () => {
    let adminToken, buyerId, renterId, bookingId, refundBookingId, paymentId;

    beforeEach(async () => {
        const admin = await User.create({
            name: 'Admin', email: 'admin@test.com', password: 'Password123', phone: '9876543210', role: 'admin', isVerified: true
        });
        adminToken = jwt.sign({ id: admin._id }, process.env.JWT_SECRET, { expiresIn: '1h' });

        const buyer = await User.create({
            name: 'Buyer', email: 'buyer@test.com', password: 'Password123', phone: '9876543211', role: 'buyer', isVerified: true
        });
        buyerId = buyer._id;

        const renter = await User.create({
            name: 'Renter', email: 'renter@test.com', password: 'Password123', phone: '9876543212', role: 'renter', isVerified: true
        });
        renterId = renter._id;

        const startDate = new Date();
        const endDate = new Date(Date.now() + 86400000);

        // Booking for payout tests (must be completed)
        const booking = await Booking.create({
            userId: buyerId,
            renterId: renterId,
            vehicleId: '650c1f1f1f1f1f1f1f1f1f1f', // Dummy ID
            startDate,
            endDate,
            pickupLocation: { address: 'Test', coordinates: [0, 0] },
            baseAmount: 1000,
            platformFee: 100,
            totalAmount: 1100,
            bookingStatus: 'completed',
            paymentStatus: 'paid',
            payout: { status: 'held', releasedAmount: 0 }
        });
        bookingId = booking._id;

        // Booking for refund tests (must be approved)
        const refundBooking = await Booking.create({
            userId: buyerId,
            renterId: renterId,
            vehicleId: '650c1f1f1f1f1f1f1f1f1f1f', // Dummy ID
            startDate,
            endDate,
            pickupLocation: { address: 'Test', coordinates: [0, 0] },
            baseAmount: 1000,
            platformFee: 100,
            totalAmount: 1100,
            bookingStatus: 'approved',
            paymentStatus: 'paid',
            payout: { status: 'held', releasedAmount: 0 }
        });
        refundBookingId = refundBooking._id;

        const payment = await Payment.create({
            bookingId: refundBookingId,
            userId: buyerId,
            razorpayOrderId: 'order_123',
            razorpayPaymentId: 'pay_123',
            amount: 1100,
            currency: 'INR',
            status: 'paid'
        });
        paymentId = payment._id;
    });

    describe('PATCH /api/v1/admin/payouts/:id/release', () => {
        it('should release full payout successfully', async () => {
            const res = await request(app)
                .patch(`/api/v1/admin/payouts/${bookingId}/release`)
                .set('Authorization', `Bearer ${adminToken}`)
                .send({ amount: 1000 }); // Base amount

            expect(res.statusCode).toBe(200);
            expect(res.body.success).toBe(true);

            const updatedBooking = await Booking.findById(bookingId);
            expect(updatedBooking.payout.status).toBe('released');
            expect(updatedBooking.payout.releasedAmount).toBe(1000);
        });

        it('should reject partial payout', async () => {
            const res = await request(app)
                .patch(`/api/v1/admin/payouts/${bookingId}/release`)
                .set('Authorization', `Bearer ${adminToken}`)
                .send({ amount: 500 }); // Partial amount

            expect(res.statusCode).toBe(400);
            expect(res.body.success).toBe(false);
            expect(res.body.message).toMatch(/Partial payouts are not supported/i);
        });
    });

    describe('POST /api/v1/payments/refund/:id', () => {
        it('should process partial refund successfully', async () => {
            const res = await request(app)
                .post(`/api/v1/payments/refund/${paymentId}`)
                .set('Authorization', `Bearer ${adminToken}`)
                .send({ amount: 500 });

            expect(res.statusCode).toBe(200);
            expect(res.body.success).toBe(true);

            const updatedPayment = await Payment.findById(paymentId);
            expect(updatedPayment.status).toBe('partially_refunded');
            expect(updatedPayment.refundAmount).toBe(500);

            const updatedBooking = await Booking.findById(refundBookingId);
            expect(updatedBooking.paymentStatus).toBe('partially_refunded');
        });

        it('should process full refund successfully', async () => {
            const res = await request(app)
                .post(`/api/v1/payments/refund/${paymentId}`)
                .set('Authorization', `Bearer ${adminToken}`)
                .send({ amount: 1100 });

            expect(res.statusCode).toBe(200);
            expect(res.body.success).toBe(true);

            const updatedPayment = await Payment.findById(paymentId);
            expect(updatedPayment.status).toBe('refunded');
            expect(updatedPayment.refundAmount).toBe(1100);

            const updatedBooking = await Booking.findById(refundBookingId);
            expect(updatedBooking.paymentStatus).toBe('refunded');
            expect(updatedBooking.bookingStatus).toBe('cancelled');
        });

        it('should reject duplicate full refund', async () => {
            // First full refund
            await request(app)
                .post(`/api/v1/payments/refund/${paymentId}`)
                .set('Authorization', `Bearer ${adminToken}`)
                .send({ amount: 1100 });

            // Second attempt
            const res = await request(app)
                .post(`/api/v1/payments/refund/${paymentId}`)
                .set('Authorization', `Bearer ${adminToken}`)
                .send({ amount: 1100 });

            expect(res.statusCode).toBe(400);
            expect(res.body.success).toBe(false);
            expect(res.body.message).toMatch(/already fully refunded/i);
        });
    });
});
