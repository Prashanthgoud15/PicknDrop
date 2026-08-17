<div align="center">
  <h1>🚗 PickNDrop</h1>
  <h3>Peer-to-Peer Vehicle Rental Marketplace</h3>
  
  <p>PickNDrop is a full-stack peer-to-peer vehicle rental platform that connects vehicle owners with renters through a digital rental workflow covering vehicle discovery, booking, payments, KYC verification, rental extensions, returns, reviews, and admin moderation.</p>
  
  > **Rent a Vehicle. Go Anywhere.**

  ![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)
  ![Node.js](https://img.shields.io/badge/Node.js-18+-339933?style=for-the-badge&logo=node.js&logoColor=white)
  ![MongoDB](https://img.shields.io/badge/MongoDB-Latest-47A248?style=for-the-badge&logo=mongodb&logoColor=white)
  ![Razorpay](https://img.shields.io/badge/Razorpay-Secure-02042B?style=for-the-badge&logo=razorpay&logoColor=white)
</div>

---

## 📖 Project Overview

PickNDrop provides a multi-role rental marketplace where:
- **Buyers** discover and book vehicles.
- **Renters** (vehicle owners) manage listings and rental requests.
- **Admins** manage KYC, vehicle approvals, payments, refunds, and platform operations.

---

## ✨ Key Features

### 🚗 Vehicle Discovery
- Vehicle browsing
- Search/filtering
- Vehicle details
- Availability

### 📅 Booking
- Date-based bookings
- Booking lifecycle
- Overlap prevention
- Booking status management

### 💳 Payments
- Razorpay integration
- Order creation
- Server-side payment signature verification
- Payment tracking
- Refund handling
- Extension payments
- Platform commission

### 📄 KYC
- Document upload
- File validation
- Cloudinary storage
- Admin document review
- Approval/rejection workflow

### 🔄 Rental Workflow
- Booking
- Payment
- Handoff
- Active rental
- Extension
- Return
- Completion
- Admin payout approval

### ⭐ Reviews
- Reviews
- Ratings
- Average rating

### 👨‍💼 Admin
- User management
- KYC verification
- Vehicle approval
- Booking management
- Payment/refund management
- Payout management

---

## 👥 User Roles

| Role | Main Responsibilities |
|------|-----------------------|
| **Buyer** | Discover vehicles, make bookings, payments, extensions and reviews |
| **Renter** | List vehicles, manage bookings, handle rental/return workflows and earnings |
| **Admin** | Manage users, KYC, vehicles, bookings, payments, refunds and payouts |

---

## 🔄 Rental Lifecycle

```text
Vehicle Listing
      ↓
Admin Approval
      ↓
Vehicle Discovery
      ↓
Booking Request
      ↓
Razorpay Payment
      ↓
Booking Confirmation
      ↓
Vehicle Handoff
      ↓
Active Rental
      ↓
Return
      ↓
Admin Review
      ↓
Payout Approval
      ↓
Completion
```

---

## 🛠️ Tech Stack

**Frontend**  
React 19 · Vite · Tailwind CSS · Framer Motion · React Router · Axios

**Backend**  
Node.js · Express.js · MongoDB · Mongoose

**Integrations**  
Razorpay · Cloudinary · Nodemailer

**Security**  
JWT · bcrypt · Helmet · CORS · Rate Limiting

**Testing**  
Jest · MongoDB Memory Server

---

## ⚙️ Engineering Highlights

- JWT authentication and protected routes
- Role-based authorization
- Server-side Razorpay signature verification
- Booking overlap prevention
- Refund idempotency
- Password validation
- File type and size validation
- Protected KYC document access
- API rate limiting
- Centralized error handling
- Environment-based secret management
- Financial state validation
- Admin-only operational controls

---

## 🧪 Testing

**24 / 24 automated tests passing**

Tested areas include:
- Authentication
- Password validation
- Role-based access control
- Booking conflict prevention
- Payment signature verification
- Refund idempotency
- Admin authorization

Frontend production build verified successfully.

---

## 🏗️ Architecture

```text
                    PickNDrop
                        │
              ┌─────────┴─────────┐
              │                   │
        React Frontend       Express Backend
              │                   │
           REST API          ┌─────┴─────┐
                             │           │
                          MongoDB   External Services
                                      │
                            ┌─────────┼─────────┐
                            │         │         │
                         Razorpay Cloudinary Nodemailer
```

---

## 🚀 Getting Started

```bash
git clone https://github.com/yourusername/picknddrop.git
cd picknddrop
```

For complete local setup, environment variables, database configuration, third-party services, and troubleshooting, see **[QUICKSTART.md](./QUICKSTART.md)**.

---

## 🌐 Demo

**Live Application:** `[Deployment URL Here]`  
**GitHub Repository:** `[Repository URL Here]`

> **Note:** Razorpay is currently configured in Test Mode for demonstration purposes.

---

## 📸 Screenshot

<!-- Add project screenshot/GIF here after deployment -->

---

## 🎯 Project Focus

PickNDrop focuses on the trust and coordination challenges of peer-to-peer vehicle rentals through identity verification, controlled booking states, payment verification, rental tracking, return confirmation, and admin moderation.
