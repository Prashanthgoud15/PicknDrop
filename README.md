# PicknDrop

PicknDrop is a full-stack peer-to-peer vehicle rental platform that helps people in India rent vehicles from verified local owners through a secure, transparent, and fully digital flow.

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react) ![Node.js](https://img.shields.io/badge/Node.js-18+-green?logo=node.js) ![MongoDB](https://img.shields.io/badge/MongoDB-Latest-13AA52?logo=mongodb) ![License](https://img.shields.io/badge/License-MIT-blue)

Users can discover vehicles, book and pay online, request extensions, and complete handoff/return workflows. Owners can manage listings and bookings from their dashboard, while admins moderate trust and platform quality through KYC and approval controls.

## Why This Project Exists

While evaluating vehicle rental platforms in India, I noticed recurring gaps in product experience:

- fragmented booking flow and unclear handoffs between renter and buyer
- weak trust signals (verification, payment confidence, and accountability)
- limited visibility for both sides during approvals, active rides, and returns

I built PicknDrop to address those real-world issues through a complete booking lifecycle, role-based workflows, and secure payment integration.

## What PicknDrop Does

PicknDrop is a full-stack marketplace where:

- buyers discover and book vehicles with online payment
- renters list vehicles, manage requests, and track earnings
- admins handle KYC/approval workflows and platform-level controls

## Key Highlights

- Complete booking lifecycle from request to completion
- Clear buyer-renter handoff for vehicle return confirmation
- Extension request and top-up payment flow
- Admin moderation for users and vehicle approvals
- Dashboard-based UX for buyer, renter, and admin personas
- Review and rating system for trust and quality feedback

## Tech Stack

### Frontend

- React 19 + Vite 7
- Tailwind CSS + Framer Motion
- React Router + Axios

### Backend

- Node.js + Express
- MongoDB + Mongoose
- Razorpay (payment orchestration + verification)
- Cloudinary (media), Nodemailer (transactional emails)

## Security and Reliability

- JWT-based authentication and role-based authorization
- Password hashing with bcrypt
- Razorpay signature verification for payment integrity
- Helmet security headers + CORS hardening
- API rate limiting to reduce abuse
- Centralized async error handling and validated request flows

## Quick Start

### Backend

```bash
cd backend
npm install
npm run dev
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend runs on `http://localhost:5173` and backend runs on `http://localhost:5000`.

## What I Learned Building PicknDrop

This project strengthened my end-to-end product engineering skills in ways recruiters care about:

- Designing multi-role systems where each role has distinct permissions and UX
- Modeling real business workflows as state transitions (booking, extension, return, completion)
- Integrating payment gateways safely, including order creation and signature verification
- Building resilient API layers with middleware-driven validation, error boundaries, and access control
- Converting ambiguous real-world process gaps into clear product behavior and user feedback
- Improving production-readiness with security-first defaults and operational safeguards

In short, PicknDrop is not just a CRUD demo. It is a problem-driven full-stack product with real workflow complexity, security considerations, and user trust built into the core architecture.

## License

MIT. See [LICENSE](LICENSE).
