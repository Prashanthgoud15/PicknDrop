<div align="center">
  <h1>🚗 PickNDrop</h1>
  <h3>Peer-to-Peer Vehicle Rental Marketplace</h3>
  
  <p>PickNDrop is a full-stack peer-to-peer vehicle rental platform that connects vehicle owners with renters through a digital workflow for discovering, booking, paying for, and managing rentals.</p>
  
  > **Rent a Vehicle. Go Anywhere.**

  ![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)
  ![Node.js](https://img.shields.io/badge/Node.js-18+-339933?style=for-the-badge&logo=node.js&logoColor=white)
  ![MongoDB](https://img.shields.io/badge/MongoDB-Latest-47A248?style=for-the-badge&logo=mongodb&logoColor=white)
  ![Razorpay](https://img.shields.io/badge/Razorpay-Secure-02042B?style=for-the-badge&logo=razorpay&logoColor=white)
</div>

---

## ✨ Why PickNDrop?

Vehicle rentals involve more than simply booking a vehicle. Users need clear verification, booking status, payment confirmation, handoff, return, and accountability.

PickNDrop was built around these workflow problems by giving buyers, vehicle owners, and admins clear roles and controlled rental states.

---

## � What is PickNDrop?

PickNDrop is a multi-role rental marketplace with separate workflows for buyers, vehicle owners, and administrators.

| 🧑 **Buyer** | 🚗 **Renter** | 🛡️ **Admin** |
|---|---|---|
| Discover & book vehicles | List & manage vehicles | Manage KYC & approvals |
| Pay & manage rentals | Manage requests & returns | Manage payments & payouts |
| Extensions & reviews | Track earnings | Platform moderation |

---

## 🛠️ Tech Stack

### Frontend
**React 19** · **Vite 7** · **Tailwind CSS** · **Framer Motion** · **React Router** · **Axios**

### Backend
**Node.js** · **Express.js** · **MongoDB** · **Mongoose**

### Services
**Razorpay** · **Cloudinary** · **Nodemailer**

### Testing
**Jest** · **MongoDB Memory Server**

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

## 🔄 How It Works

```text
🚗 LIST → 🛡️ APPROVE → 🔎 DISCOVER → 📅 BOOK → 💳 PAY → 🔑 HANDOFF → 🛣️ RENT → ↩️ RETURN → 💰 COMPLETE
```

Each stage is controlled by role-specific permissions and booking/payment states.

---

## � Security & Reliability

Security and data integrity are handled through authentication, authorization, validation, and server-side payment verification.

- JWT-based authentication
- Role-based access control
- bcrypt password hashing
- Razorpay server-side payment signature verification
- Helmet security headers
- CORS configuration
- API rate limiting
- File type and size validation
- Centralized error handling
- Protected admin routes

---

## 🧪 Testing

**24 / 24 automated tests passing**

Tested areas:
Authentication · Password Validation · RBAC · Booking Conflicts · Payment Verification · Refund Idempotency · Admin Authorization

Frontend production build verified successfully.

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
**Repository:** `[Repository URL Here]`

> **Note:** Razorpay is currently configured in Test Mode for demonstration purposes.

---

## 🎯 Project Snapshot

PickNDrop brings vehicle discovery, booking, payments, KYC verification, rental management, and admin moderation together in one role-based full-stack application.
