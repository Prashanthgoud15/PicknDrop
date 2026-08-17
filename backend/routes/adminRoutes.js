const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { protect, restrictTo } = require('../middleware/auth');

// Public stats (no auth required)
router.get('/stats', adminController.getPublicStats);

// All admin routes require admin role
router.use(protect);
router.use(restrictTo('admin'));

router.get('/dashboard', adminController.getDashboardStats);

// User management
router.get('/users', adminController.getAllUsers);
router.patch('/users/:id/suspend', adminController.toggleUserSuspension);
router.patch('/users/:userId/verify-kyc', adminController.verifyKYC);
router.patch('/users/:userId/reject-kyc', adminController.rejectKYC);

// Vehicle management
router.get('/vehicles', adminController.getAllVehiclesAdmin);
router.patch('/vehicles/:id/approve', adminController.approveVehicle);

// Bookings & Payments
router.get('/bookings', adminController.getAllBookingsAdmin);
router.get('/payments', adminController.getAllPayments);
router.get('/payouts', adminController.getPayoutQueue);
router.patch('/payouts/:bookingId/release', adminController.releaseRenterPayout);

// Platform settings
router.patch('/settings/commission', adminController.updateCommission);
router.get('/settings/late-return', adminController.getLateReturnPolicy);
router.patch('/settings/late-return', adminController.updateLateReturnPolicy);

module.exports = router;
