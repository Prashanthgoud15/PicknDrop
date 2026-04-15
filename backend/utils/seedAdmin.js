/**
 * Seed Admin User Script
 * Run: node utils/seedAdmin.js
 * Creates the first admin account (admin cannot self-register)
 */
require('dotenv').config({ path: '../.env' });
const mongoose = require('mongoose');
const User = require('../models/User');

const seedAdmin = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('✅ Connected to MongoDB');

        const existing = await User.findOne({ role: 'admin' });
        if (existing) {
            console.log('⚠️  Admin already exists:', existing.email);
            process.exit(0);
        }

        const admin = await User.create({
            name: 'Super Admin',
            email: 'admin@picknddrop.com',
            phone: '9999999999',
            password: 'Admin@123456', // Change this immediately!
            role: 'admin',
            isVerified: true,
        });

        console.log('✅ Admin created successfully!');
        console.log('📧 Email:', admin.email);
        console.log('🔑 Password: Admin@123456  (CHANGE THIS IMMEDIATELY!)');
        process.exit(0);
    } catch (err) {
        console.error('❌ Error seeding admin:', err.message);
        process.exit(1);
    }
};

seedAdmin();
