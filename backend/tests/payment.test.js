const request = require('supertest');
const app = require('../server');
const User = require('../models/User');
const Vehicle = require('../models/Vehicle');
const Booking = require('../models/Booking');
const Payment = require('../models/Payment');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');

jest.mock('razorpay', () => {
    return jest.fn().mockImplementation(() => ({
        orders: {
            create: jest.fn().mockResolvedValue({ id: 'order_test123', amount: 1000, currency: 'INR', receipt: 'rcpt_1', notes: {} })
        },
        payments: {
            refund: jest.fn().mockResolvedValue({ id: 'rfnd_test123' })
        }
    }));
});

jest.mock('../services/emailService', () => ({
    sendBookingConfirmationEmail: jest.fn().mockResolvedValue(true),
    sendRenterBookingConfirmedEmail: jest.fn().mockResolvedValue(true),
}));

describe('Payment Endpoints', () => {
    let buyerToken, vehicleId, buyerId, bookingId;

    beforeEach(async () => {
        const buyer = await User.create({
            name: 'Buyer', email: 'buyer@test.com', password: 'Password123', phone: '9876543210', role: 'buyer', isVerified: true
        });
        buyerId = buyer._id;
        buyerToken = jwt.sign({ id: buyer._id }, process.env.JWT_SECRET, { expiresIn: '1h' });

        const renter = await User.create({
            name: 'Renter', email: 'renter@test.com', password: 'Password123', phone: '9876543211', role: 'renter', isVerified: true
        });

        const vehicle = await Vehicle.create({
            ownerId: renter._id,
            vehicleName: 'Test Car',
            brand: 'Test Brand',
            type: 'car',
            fuelType: 'petrol',
            transmission: 'manual',
            seatingCapacity: 4,
            pricePerHour: 100,
            pricePerDay: 2000,
            description: 'Test description',
            yearOfManufacture: 2020,
            registrationNumber: 'TEST1234',
            images: ['test.jpg'],
            location: {
                type: 'Point',
                coordinates: [77.5946, 12.9716],
                address: 'Test Address',
                city: 'Bangalore',
                state: 'Karnataka',
                pincode: '560001'
            },
            isApproved: true,
            isActive: true,
            availabilityDates: []
        });
        vehicleId = vehicle._id;

        const startDate = new Date();
        startDate.setDate(startDate.getDate() + 1);
        const endDate = new Date(startDate);
        endDate.setDate(endDate.getDate() + 2);

        const booking = await Booking.create({
            userId: buyerId,
            renterId: renter._id,
            vehicleId: vehicleId,
            startDate,
            endDate,
            pickupLocation: { address: 'Test Pickup', coordinates: [77.5, 12.9] },
            baseAmount: 4000,
            platformFee: 400,
            totalAmount: 4400,
            bookingStatus: 'pending',
            paymentStatus: 'pending',
            paymentDeadline: new Date(Date.now() + 10 * 60000)
        });
        bookingId = booking._id;
    });

    describe('POST /api/v1/payments/create-order', () => {
        it('should create a payment order successfully', async () => {
            const res = await request(app)
                .post('/api/v1/payments/create-order')
                .set('Authorization', `Bearer ${buyerToken}`)
                .send({ bookingId });

            expect(res.statusCode).toBe(200);
            expect(res.body.success).toBe(true);
            expect(res.body.data.orderId).toBe('order_test123');

            const payment = await Payment.findOne({ bookingId });
            expect(payment).not.toBeNull();
            expect(payment.status).toBe('created');
        });
    });

    describe('POST /api/v1/payments/verify', () => {
        it('should verify payment and confirm booking', async () => {
            // First create order
            await request(app)
                .post('/api/v1/payments/create-order')
                .set('Authorization', `Bearer ${buyerToken}`)
                .send({ bookingId });

            // Mock process.env for signature check
            process.env.RAZORPAY_KEY_SECRET = 'test_secret';

            // Generate valid signature
            const orderId = 'order_test123';
            const paymentId = 'pay_test123';
            const signature = crypto
                .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
                .update(`${orderId}|${paymentId}`)
                .digest('hex');

            const res = await request(app)
                .post('/api/v1/payments/verify')
                .set('Authorization', `Bearer ${buyerToken}`)
                .send({
                    razorpay_order_id: orderId,
                    razorpay_payment_id: paymentId,
                    razorpay_signature: signature
                });

            expect(res.statusCode).toBe(200);
            expect(res.body.success).toBe(true);

            const updatedBooking = await Booking.findById(bookingId);
            expect(updatedBooking.bookingStatus).toBe('approved');
            expect(updatedBooking.paymentStatus).toBe('paid');
            expect(updatedBooking.paymentDeadline).toBeNull();

            const updatedPayment = await Payment.findOne({ bookingId });
            expect(updatedPayment.status).toBe('paid');
        });

        it('should reject invalid signature', async () => {
            await request(app)
                .post('/api/v1/payments/create-order')
                .set('Authorization', `Bearer ${buyerToken}`)
                .send({ bookingId });

            const res = await request(app)
                .post('/api/v1/payments/verify')
                .set('Authorization', `Bearer ${buyerToken}`)
                .send({
                    razorpay_order_id: 'order_test123',
                    razorpay_payment_id: 'pay_test123',
                    razorpay_signature: 'invalid_signature'
                });

            expect(res.statusCode).toBe(400);
            expect(res.body.success).toBe(false);
            expect(res.body.message).toMatch(/Invalid signature/i);
        });
    });
});
