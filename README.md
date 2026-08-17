<div align="center">
  <h1>🚗 PickNDrop</h1>
  <p><strong>A Premium Peer-to-Peer Vehicle Rental Marketplace</strong></p>
  
  ![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)
  ![Node.js](https://img.shields.io/badge/Node.js-18+-339933?style=for-the-badge&logo=node.js&logoColor=white)
  ![MongoDB](https://img.shields.io/badge/MongoDB-Latest-47A248?style=for-the-badge&logo=mongodb&logoColor=white)
  ![Razorpay](https://img.shields.io/badge/Razorpay-Secure-02042B?style=for-the-badge&logo=razorpay&logoColor=white)
</div>

<br />

PickNDrop is a full-stack, peer-to-peer vehicle rental platform designed to bridge the gap between vehicle owners and renters in India. It provides a secure, transparent, and fully digital workflow for discovering, booking, and managing vehicle rentals.

---

## ✨ Why PickNDrop?

While evaluating existing vehicle rental platforms, I noticed recurring gaps in the product experience:
- 📉 **Fragmented booking flows** and unclear handoffs between renters and buyers.
- 🔓 **Weak trust signals** regarding verification, payment confidence, and accountability.
- 🙈 **Limited visibility** during approvals, active rides, and returns.

**PickNDrop** was built to solve these real-world issues by introducing a complete booking lifecycle, strict role-based workflows, and secure payment orchestration.

---

## 🚀 Features at a Glance

### 🧑‍💻 For Buyers (Renters)
- **Seamless Discovery**: Browse verified vehicles with advanced filtering.
- **Secure Booking**: Book and pay online instantly via Razorpay.
- **Trip Management**: Request trip extensions and manage active rentals from a clean dashboard.

### 🔑 For Vehicle Owners
- **Listing Management**: Easily list vehicles and set pricing.
- **Booking Controls**: Approve or reject booking requests with full visibility into buyer profiles.
- **Handoff Workflow**: Securely confirm vehicle handoffs and returns.

### 🛡️ For Admins
- **Trust & Safety**: Moderate users through a dedicated KYC document review system.
- **Platform Quality**: Approve or reject vehicle listings before they go public.
- **Financial Oversight**: Manage payouts and platform commissions.

---

## 🛠️ Tech Stack

**Frontend**
- ⚛️ **React 19** + **Vite 7** for a blazing-fast UI.
- 🎨 **Tailwind CSS** + **Framer Motion** for premium, glassmorphic aesthetics and micro-animations.
- 🛣️ **React Router** for seamless navigation.

**Backend**
- 🟢 **Node.js** + **Express** for a robust API layer.
- 🍃 **MongoDB** + **Mongoose** for flexible data modeling.
- 💳 **Razorpay** for secure payment orchestration and signature verification.
- ☁️ **Cloudinary** for media storage & **Nodemailer** for transactional emails.

---

## 🔒 Security & Reliability

PickNDrop isn't just a CRUD app; it's built with production-grade security in mind:
- **Authentication**: JWT-based auth with strict role-based access control (RBAC).
- **Data Integrity**: Password hashing with bcrypt and Razorpay signature verification.
- **Hardening**: Helmet security headers, CORS configuration, and API rate limiting.
- **Resilience**: Centralized async error handling and validated request flows.

---

## 🚦 Quick Start

### 1. Clone the repository
```bash
git clone https://github.com/yourusername/picknddrop.git
cd picknddrop
```

### 2. Backend Setup
```bash
cd backend
npm install
# Create a .env file based on .env.example
npm run dev
```

### 3. Frontend Setup
```bash
cd frontend
npm install
# Create a .env file based on .env.example
npm run dev
```

> **Note:** The frontend runs on `http://localhost:5173` and the backend on `http://localhost:5000`.

---

## 🧠 What I Learned

Building PickNDrop strengthened my end-to-end product engineering skills in ways that matter:
- **System Design**: Architecting multi-role systems where buyers, owners, and admins have distinct permissions and UX.
- **State Machines**: Modeling real business workflows as state transitions (Booking → Extension → Return → Completion).
- **FinTech Integration**: Safely integrating payment gateways, handling order creation, and verifying webhook signatures.
- **API Resilience**: Building robust API layers with middleware-driven validation, error boundaries, and access control.
- **Product Sense**: Converting ambiguous real-world process gaps into clear product behavior and user feedback.

PickNDrop is a problem-driven full-stack product with real workflow complexity, security considerations, and user trust built into its core architecture.
