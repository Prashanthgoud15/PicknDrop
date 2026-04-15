const express = require('express');
const router = express.Router();
const bookingController = require('../controllers/bookingController');
const { protect, restrictTo } = require('../middleware/auth');

router.use(protect);

// Buyer routes
router.post('/', restrictTo('buyer'), bookingController.createBooking);
router.get('/my-bookings', restrictTo('buyer'), bookingController.getMyBookings);
router.patch('/:id/cancel', restrictTo('buyer', 'admin'), bookingController.cancelBooking);
router.patch('/:id/extension-request', restrictTo('buyer'), bookingController.requestExtension);
router.patch('/:id/return-request', restrictTo('buyer'), bookingController.requestReturn);
router.patch('/:id/dispute', restrictTo('buyer', 'renter', 'admin'), bookingController.raiseDispute);

// Renter routes
router.get('/renter/requests', restrictTo('renter'), bookingController.getRenterBookings);
router.patch('/:id/status', restrictTo('renter', 'admin'), bookingController.updateBookingStatus);
router.patch('/:id/complete', restrictTo('renter'), bookingController.completeBooking);
router.patch('/:id/extension-response', restrictTo('renter', 'admin'), bookingController.respondExtensionRequest);
router.patch('/:id/dispute/resolve', restrictTo('admin'), bookingController.resolveDispute);
router.get('/renter/earnings', restrictTo('renter'), bookingController.getRenterEarnings);

module.exports = router;
