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

**Frontend:** ![React](https://img.shields.io/badge/React-20232A?style=flat-square&logo=react&logoColor=61DAFB) ![Vite](https://img.shields.io/badge/Vite-B73BFE?style=flat-square&logo=vite&logoColor=FFD62E) ![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=flat-square&logo=tailwind-css&logoColor=white) ![Framer Motion](https://img.shields.io/badge/Framer_Motion-0055FF?style=flat-square&logo=framer&logoColor=white) ![React Router](https://img.shields.io/badge/React_Router-CA4245?style=flat-square&logo=react-router&logoColor=white) ![Axios](https://img.shields.io/badge/Axios-5A29E4?style=flat-square&logo=axios&logoColor=white)

**Backend:** ![Node.js](https://img.shields.io/badge/Node.js-43853D?style=flat-square&logo=node.js&logoColor=white) ![Express.js](https://img.shields.io/badge/Express.js-404D59?style=flat-square) ![MongoDB](https://img.shields.io/badge/MongoDB-4EA94B?style=flat-square&logo=mongodb&logoColor=white) ![Mongoose](https://img.shields.io/badge/Mongoose-880000?style=flat-square&logo=mongoose&logoColor=white)

**Services:** ![Razorpay](https://img.shields.io/badge/Razorpay-02042B?style=flat-square&logo=razorpay&logoColor=white) ![Cloudinary](https://img.shields.io/badge/Cloudinary-3448C5?style=flat-square&logo=cloudinary&logoColor=white) ![Nodemailer](https://img.shields.io/badge/Nodemailer-22B573?style=flat-square&logo=nodemailer&logoColor=white)

**Testing:** ![Jest](https://img.shields.io/badge/Jest-C21325?style=flat-square&logo=jest&logoColor=white) ![MongoDB Memory Server](https://img.shields.io/badge/MongoDB_Memory_Server-4EA94B?style=flat-square&logo=mongodb&logoColor=white)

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

## 🔐 Security & Reliability

| Area | Implementation |
|---|---|
| **Auth & Access** | JWT, bcrypt, Role-based access control (RBAC), Protected admin routes |
| **Payments** | Razorpay server-side payment signature verification |
| **API Security** | Helmet headers, CORS configuration, API rate limiting |
| **Data Integrity** | File type/size validation, Centralized error handling |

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

**Live Application:** ``  
**Repository:** `https://github.com/Prashanthgoud15/PicknDrop`

> **Note:** Razorpay is currently configured in Test Mode for demonstration purposes.

---

## 🎯 Project Snapshot

PickNDrop brings vehicle discovery, booking, payments, KYC verification, rental management, and admin moderation together in one role-based full-stack application.
