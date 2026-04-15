# PicknDrop Backend

Backend API for PicknDrop vehicle rental marketplace.

## Stack

- Node.js
- Express
- MongoDB + Mongoose
- JWT authentication
- Razorpay integration
- Cloudinary file storage
- Nodemailer email delivery

## API Base

- API version base: /api/v1
- Health endpoint: /health

## Major Route Groups

- /api/v1/auth
- /api/v1/vehicles
- /api/v1/bookings
- /api/v1/payments
- /api/v1/reviews
- /api/v1/admin

## Security Middleware

- Helmet
- CORS with configured client origin
- Global API rate limit
- JWT protect middleware
- Role-based restrict middleware

## Core Business Modules

- authController: register/login/profile/password/KYC/wishlist
- vehicleController: listing CRUD, filters, availability, renter inventory
- bookingController: booking creation, status transitions, cancellations, earnings
- paymentController: Razorpay order creation, verification, refunds
- reviewController: create/delete/reply and vehicle review retrieval
- adminController: dashboard, users, approvals, bookings, payments, commission

## Data Models

- User
- Vehicle
- Booking
- Payment
- Review

## Local Setup

1. Install dependencies
   - npm install
2. Configure environment
   - copy .env.example to .env
   - fill all required secrets and service credentials
3. Run server
   - npm run dev

Default port: 5000

## Scripts

- npm run dev
- npm start
- npm test

## Environment Variables

See .env.example for required keys:
- server and app mode
- Mongo URI
- JWT secret and expiry
- Cloudinary credentials
- Razorpay credentials
- email SMTP values
- client URL
- platform commission

## Operational Notes

- booking and payment flow is tightly coupled to signature verification
- keep frontend route contracts aligned with response fields
- enforce strict validation for status updates and admin actions
