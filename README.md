<div align="center">
  <h1>🚗 PickNDrop</h1>
  <h3>Peer-to-Peer Vehicle Rental Marketplace</h3>
  
  <p>A full-stack platform connecting vehicle owners with renters through a secure digital workflow covering discovery, booking, payments, KYC, and admin moderation.</p>
  
  > **Rent a Vehicle. Go Anywhere.**

  ![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)
  ![Node.js](https://img.shields.io/badge/Node.js-18+-339933?style=for-the-badge&logo=node.js&logoColor=white)
  ![MongoDB](https://img.shields.io/badge/MongoDB-Latest-47A248?style=for-the-badge&logo=mongodb&logoColor=white)
  ![Razorpay](https://img.shields.io/badge/Razorpay-Secure-02042B?style=for-the-badge&logo=razorpay&logoColor=white)
</div>

---

## 📖 What is PickNDrop?

PickNDrop is a multi-role rental marketplace that models the complete vehicle rental lifecycle, providing distinct workflows for three types of users:

| 🧑 **Buyer** | 🚗 **Renter** | 🛡️ **Admin** |
|---|---|---|
| Discover & book vehicles | List & manage vehicles | Manage KYC & approvals |
| Pay & manage rentals | Manage requests & returns | Manage payments & payouts |
| Extensions & reviews | Track earnings | Platform moderation |

---

## ✨ Key Features

| 🚗 **Vehicle Discovery** | 📅 **Booking** | 💳 **Payments** |
|---|---|---|
| Search & filtering | Date-based booking | Razorpay integration |
| Vehicle availability | Conflict prevention | Signature verification |
| Vehicle details | Booking lifecycle | Refunds & extensions |

| 📄 **KYC Verification** | 🔄 **Rental Workflow** | 👨‍💼 **Admin Controls** |
|---|---|---|
| Document validation | Handoff & return | User management |
| Cloudinary storage | Extensions | Vehicle approval |
| Admin review | Completion | KYC & payouts |

| ⭐ **Reviews & Ratings** | 🔐 **Authentication** | ☁️ **Integrations** |
|---|---|---|
| Reviews | JWT + RBAC | Cloudinary |
| Ratings | Protected routes | Nodemailer |
| Average ratings | Rate limiting | Razorpay |

---

## 🛠️ Tech Stack

### Frontend
`React 19` `Vite` `Tailwind CSS` `Framer Motion` `React Router` `Axios`

### Backend
`Node.js` `Express.js` `MongoDB` `Mongoose`

### Services
`Razorpay` `Cloudinary` `Nodemailer`

### Testing & Security
`Jest` `MongoDB Memory Server` `JWT` `bcrypt` `Helmet` `CORS` `Rate Limiting`

---

## 🔄 How It Works

```text
LIST  →  APPROVE  →  BOOK  →  PAY  →  RENT  →  RETURN  →  COMPLETE
```
PickNDrop models the rental journey as controlled state transitions with role-specific actions at each stage.

---

## 🔐 Engineering & Testing

| Area | Implementation |
|---|---|
| **Authentication** | JWT + bcrypt |
| **Authorization** | Role-based access control (RBAC) |
| **Payments** | Razorpay server-side signature verification |
| **Data Integrity** | Booking conflict prevention + refund idempotency |
| **File Security** | Type/size validation + protected KYC access |
| **API Security** | Helmet + CORS + rate limiting |
| **Error Handling** | Centralized async error handling |

<br/>

🧪 **Testing**

**24 / 24 automated tests passing**

`Auth` · `RBAC` · `Booking Conflicts` · `Payment Verification` · `Refund Idempotency` · `Admin Authorization` · `Password Validation`

*Frontend production build verified successfully.*

---

## 🏗️ Architecture

```text
React + Vite
      │
      │ REST / Axios
      ▼
Node.js + Express
      │
 ┌────┼───────────────┐
 ▼    ▼               ▼
MongoDB Razorpay   Cloudinary
                      │
                  Nodemailer
```

---

## 🚀 Getting Started

```bash
git clone https://github.com/yourusername/picknddrop.git
cd picknddrop
```

For complete environment setup, database configuration, third-party services, and troubleshooting, see **[QUICKSTART.md](./QUICKSTART.md)**.

---

## 🌐 Demo

**Live Application:** `[Deployment URL Here]`  
**Repository:** `[Repository URL Here]`

> **Note:** Razorpay is currently configured in Test Mode for demonstration purposes.

---

## 🎯 Project Snapshot

PickNDrop combines multi-role authorization, booking state management, payment verification, KYC workflows, file validation, and admin moderation into one full-stack rental marketplace.
