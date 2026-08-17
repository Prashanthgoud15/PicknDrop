const request = require('supertest');
const app = require('../server');
const User = require('../models/User');

// Mock email service to prevent actual emails during tests
jest.mock('../services/emailService', () => ({
    sendWelcomeEmail: jest.fn().mockResolvedValue(true),
}));

describe('Auth Endpoints', () => {
    const testUser = {
        name: 'Test Buyer',
        email: 'buyer@test.com',
        password: 'Password123',
        phone: '9876543210',
        role: 'buyer'
    };

    describe('POST /api/v1/auth/register', () => {
        it('should register a new user successfully', async () => {
            const res = await request(app)
                .post('/api/v1/auth/register')
                .send(testUser);

            expect(res.statusCode).toBe(201);
            expect(res.body.success).toBe(true);
            expect(res.body.data.user.email).toBe(testUser.email);
            expect(res.body.data.token).toBeDefined();
        });

        it('should reject duplicate email', async () => {
            await User.create(testUser);

            const res = await request(app)
                .post('/api/v1/auth/register')
                .send(testUser);

            expect(res.statusCode).toBe(409);
            expect(res.body.success).toBe(false);
        });

        it('should reject weak password (no digit)', async () => {
            const res = await request(app)
                .post('/api/v1/auth/register')
                .send({ ...testUser, password: 'Password' });

            expect(res.statusCode).toBe(422); // express-validator
            expect(res.body.success).toBe(false);
            expect(res.body.errors[0].message).toMatch(/number/);
        });
    });

    describe('POST /api/v1/auth/login', () => {
        beforeEach(async () => {
            await User.create(testUser);
        });

        it('should login successfully with correct credentials', async () => {
            const res = await request(app)
                .post('/api/v1/auth/login')
                .send({ email: testUser.email, password: testUser.password });

            expect(res.statusCode).toBe(200);
            expect(res.body.success).toBe(true);
            expect(res.body.data.token).toBeDefined();
        });

        it('should reject incorrect password', async () => {
            const res = await request(app)
                .post('/api/v1/auth/login')
                .send({ email: testUser.email, password: 'WrongPassword123' });

            expect(res.statusCode).toBe(401);
            expect(res.body.success).toBe(false);
        });
    });
});
