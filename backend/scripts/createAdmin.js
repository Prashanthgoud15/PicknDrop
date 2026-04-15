/**
 * One-time script to create the admin account in MongoDB Atlas.
 * Run: node scripts/createAdmin.js
 */

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env'), override: true });

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');

const ADMIN = {
    name: 'PND Admin',
    email: 'techflue01@gmail.com',
    password: 'techflue01@',
    phone: '9000000001',
    role: 'admin',
};

(async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('✅ Connected to MongoDB');

        // Check if admin already exists
        const existing = await User.findOne({ email: ADMIN.email });
        if (existing) {
            if (existing.role !== 'admin') {
                existing.role = 'admin';
                await existing.save();
                console.log('♻️  Existing user promoted to admin:', ADMIN.email);
            } else {
                console.log('✅ Admin already exists:', ADMIN.email);
            }
            return;
        }

        // Hash password manually (bypassing validation since we insert directly)
        const hashedPassword = await bcrypt.hash(ADMIN.password, 12);

        await User.create({
            name: ADMIN.name,
            email: ADMIN.email,
            phone: ADMIN.phone,
            password: hashedPassword,
            role: ADMIN.role,
            isVerified: true,
        });

        console.log('🎉 Admin account created successfully!');
        console.log('   Email   :', ADMIN.email);
        console.log('   Password: [hidden]');
        console.log('   Role    : admin');

    } catch (err) {
        console.error('❌ Error:', err.message);
    } finally {
        await mongoose.disconnect();
        console.log('🔌 Disconnected');
        process.exit(0);
    }
})();
