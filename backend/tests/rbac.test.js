const request = require('supertest');
const app = require('../server');
const User = require('../models/User');
const jwt = require('jsonwebtoken');

describe('Role-Based Access Control (RBAC)', () => {
    let buyerToken, renterToken, adminToken;

    beforeEach(async () => {
        const buyer = await User.create({
            name: 'Buyer', email: 'buyer@test.com', password: 'Password123', phone: '9876543210', role: 'buyer', isVerified: true
        });
        buyerToken = jwt.sign({ id: buyer._id }, process.env.JWT_SECRET, { expiresIn: '1h' });

        const renter = await User.create({
            name: 'Renter', email: 'renter@test.com', password: 'Password123', phone: '9876543211', role: 'renter', isVerified: true
        });
        renterToken = jwt.sign({ id: renter._id }, process.env.JWT_SECRET, { expiresIn: '1h' });

        const admin = await User.create({
            name: 'Admin', email: 'admin@test.com', password: 'Password123', phone: '9876543212', role: 'admin', isVerified: true
        });
        adminToken = jwt.sign({ id: admin._id }, process.env.JWT_SECRET, { expiresIn: '1h' });
    });

    describe('Admin Routes Protection', () => {
        it('should deny buyer access to admin dashboard', async () => {
            const res = await request(app)
                .get('/api/v1/admin/dashboard')
                .set('Authorization', `Bearer ${buyerToken}`);

            expect(res.statusCode).toBe(403);
            expect(res.body.message).toMatch(/Access denied/i);
        });

        it('should deny renter access to admin dashboard', async () => {
            const res = await request(app)
                .get('/api/v1/admin/dashboard')
                .set('Authorization', `Bearer ${renterToken}`);

            expect(res.statusCode).toBe(403);
            expect(res.body.message).toMatch(/Access denied/i);
        });

        it('should allow admin access to admin dashboard', async () => {
            const res = await request(app)
                .get('/api/v1/admin/dashboard')
                .set('Authorization', `Bearer ${adminToken}`);

            expect(res.statusCode).toBe(200);
        });
    });

    describe('Renter Routes Protection', () => {
        it('should deny buyer access to renter vehicles', async () => {
            const res = await request(app)
                .get('/api/v1/vehicles/renter/my-vehicles')
                .set('Authorization', `Bearer ${buyerToken}`);

            expect(res.statusCode).toBe(403);
            expect(res.body.message).toMatch(/Access denied/i);
        });

        it('should allow renter access to renter vehicles', async () => {
            const res = await request(app)
                .get('/api/v1/vehicles/renter/my-vehicles')
                .set('Authorization', `Bearer ${renterToken}`);

            expect(res.statusCode).toBe(200);
        });
    });
});
