const request = require('supertest');
const app = require('../server');
const User = require('../models/User');
const Vehicle = require('../models/Vehicle');
const Booking = require('../models/Booking');
const jwt = require('jsonwebtoken');

jest.mock('../services/emailService', () => ({
    sendBookingConfirmationEmail: jest.fn().mockResolvedValue(true),
    sendRenterBookingConfirmedEmail: jest.fn().mockResolvedValue(true),
}));

describe('Booking Endpoints', () => {
    let buyerToken, buyer2Token, renterToken, vehicleId, buyerId, renterId;

    beforeEach(async () => {
        const renter = await User.create({
            name: 'Renter', email: 'renter@test.com', password: 'Password123', phone: '9876543210', role: 'renter', isVerified: true
        });
        renterId = renter._id;
        renterToken = jwt.sign({ id: renter._id }, process.env.JWT_SECRET, { expiresIn: '1h' });

        const buyer = await User.create({
            name: 'Buyer', email: 'buyer@test.com', password: 'Password123', phone: '9876543211', role: 'buyer', isVerified: true
        });
        buyerId = buyer._id;
        buyerToken = jwt.sign({ id: buyer._id }, process.env.JWT_SECRET, { expiresIn: '1h' });

        const buyer2 = await User.create({
            name: 'Buyer2', email: 'buyer2@test.com', password: 'Password123', phone: '9876543212', role: 'buyer', isVerified: true
        });
        buyer2Token = jwt.sign({ id: buyer2._id }, process.env.JWT_SECRET, { expiresIn: '1h' });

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
    });

    describe('POST /api/v1/bookings', () => {
        it('should create a booking successfully', async () => {
            const startDate = new Date();
            startDate.setDate(startDate.getDate() + 1);
            const endDate = new Date(startDate);
            endDate.setDate(endDate.getDate() + 2);

            const res = await request(app)
                .post('/api/v1/bookings')
                .set('Authorization', `Bearer ${buyerToken}`)
                .send({
                    vehicleId,
                    startDate: startDate.toISOString(),
                    endDate: endDate.toISOString(),
                    pickupAddress: 'Test Pickup',
                    pickupLng: 77.5,
                    pickupLat: 12.9,
                    dropAddress: 'Test Drop',
                    dropLng: 77.5,
                    dropLat: 12.9
                });

            expect(res.statusCode).toBe(201);
            expect(res.body.success).toBe(true);
            expect(res.body.data.booking.bookingStatus).toBe('pending');
            expect(res.body.data.booking.paymentStatus).toBe('pending');
        });

        it('should reject overlapping bookings', async () => {
            const startDate = new Date();
            startDate.setDate(startDate.getDate() + 1);
            const endDate = new Date(startDate);
            endDate.setDate(endDate.getDate() + 2);

            // Create first booking
            await request(app)
                .post('/api/v1/bookings')
                .set('Authorization', `Bearer ${buyerToken}`)
                .send({
                    vehicleId,
                    startDate: startDate.toISOString(),
                    endDate: endDate.toISOString(),
                    pickupAddress: 'Test Pickup',
                    pickupLng: 77.5,
                    pickupLat: 12.9,
                    dropAddress: 'Test Drop',
                    dropLng: 77.5,
                    dropLat: 12.9
                });

            // Attempt second booking for same dates with a different buyer
            const res = await request(app)
                .post('/api/v1/bookings')
                .set('Authorization', `Bearer ${buyer2Token}`)
                .send({
                    vehicleId,
                    startDate: startDate.toISOString(),
                    endDate: endDate.toISOString(),
                    pickupAddress: 'Test Pickup',
                    pickupLng: 77.5,
                    pickupLat: 12.9,
                    dropAddress: 'Test Drop',
                    dropLng: 77.5,
                    dropLat: 12.9
                });

            expect(res.statusCode).toBe(409);
            expect(res.body.success).toBe(false);
            expect(res.body.message).toMatch(/temporarily reserved/i);
        });
    });
});
