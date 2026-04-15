# Quick Start

Clone, install, configure, run.

## Setup

```bash
# 1. Clone and install
git clone https://github.com/yourusername/picknddrop.git
cd picknddrop

# 2. Backend setup
cd backend
npm install
cp .env.example .env
# Edit .env: Set MONGO_URI and JWT_SECRET (minimum)
npm run dev  # Runs on :5000
```

```bash
# 3. Frontend setup (new terminal)
cd frontend
npm install
npm run dev  # Runs on :5173
```

## Test It

1. Go to http://localhost:5173
2. Register as Buyer and Renter
3. Create a vehicle (as Renter)
4. Book it (as Buyer)
5. Test payment with card: `4111 1111 1111 1111` (Razorpay test)

## Minimal .env

```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://localhost:27017/picknddrop
JWT_SECRET=dev_secret_key
CLOUDINARY_CLOUD_NAME=demo
CLOUDINARY_API_KEY=demo
CLOUDINARY_API_SECRET=demo
RAZORPAY_KEY_ID=demo
RAZORPAY_KEY_SECRET=demo
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_app_password
CLIENT_URL=http://localhost:5173
PLATFORM_COMMISSION=10
```

## Troubleshooting

**MongoDB fails:** Check MONGO_URI is correct  
**Port in use:** Change PORT in .env or kill existing process  
**CORS error:** Restart backend, clear browser cache  

See README.md for full documentation.
