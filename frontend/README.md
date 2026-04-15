# PicknDrop Frontend

Frontend application for PicknDrop, a vehicle rental marketplace with buyer, renter, and admin experiences.

## Stack

- React 19
- Vite 7
- React Router
- Axios
- Tailwind CSS
- Framer Motion
- Recharts

## Frontend Responsibilities

- public browsing pages (home, listings, details, informational pages)
- authentication and profile screens
- buyer dashboard (bookings, wishlist, profile, KYC)
- renter dashboard (vehicles, booking requests, earnings, profile, reviews)
- admin dashboard (users, vehicle approvals, bookings, payments, settings)

## Routing Overview

Public routes:
- /
- /vehicles
- /vehicles/:id
- /about
- /how-it-works

Auth routes:
- /login
- /register
- /forgot-password
- /reset-password/:token
- /admin-login

Protected routes:
- /buyer/*
- /renter/*
- /admin/*

Access control is handled by ProtectedRoute based on authenticated user role.

## API Client Layer

API calls are grouped in src/api/services.js:
- authAPI
- vehicleAPI
- bookingAPI
- paymentAPI
- reviewAPI
- adminAPI

Axios instance in src/api/axios.js:
- base URL from VITE_API_URL or /api/v1
- auto-attach Bearer token from local storage
- clears auth and redirects to /login on 401

## Auth State

Global auth is managed by src/context/AuthContext.jsx.

Primary behavior:
- stores token/user in local storage
- hydrates user on app load
- exposes role helpers and auth actions

## Key UX Flows

### Buyer flow
1. browse vehicles
2. open vehicle detail
3. create booking
4. complete payment in modal
5. track booking status
6. submit review after completion

### Renter flow
1. upload KYC
2. create vehicle listing
3. receive booking requests
4. approve/reject and manage active rides
5. complete booking
6. monitor earnings

### Admin flow
1. verify KYC
2. approve/reject vehicles
3. monitor bookings and payments
4. apply operational controls

## Setup

1. Install dependencies
	- npm install
2. Configure environment
	- set VITE_API_URL if backend is not proxied to /api/v1
3. Start development server
	- npm run dev

## Available Scripts

- npm run dev
- npm run build
- npm run preview
- npm run lint

## Build Notes

- production build uses Vite bundling and route-level lazy loading
- ensure backend CORS CLIENT_URL includes the deployed frontend origin

## Troubleshooting

- If requests fail with 401 repeatedly: clear local storage auth values and login again
- If API calls hit wrong host: set VITE_API_URL correctly
- If payments do not open: verify Razorpay script loading and backend payment endpoints
