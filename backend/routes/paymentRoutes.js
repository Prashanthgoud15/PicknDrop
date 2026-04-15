const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/paymentController');
const { protect, restrictTo } = require('../middleware/auth');

router.use(protect);

router.post('/create-order', restrictTo('buyer'), paymentController.createOrder);
router.post('/create-extension-order', restrictTo('buyer'), paymentController.createExtensionOrder);
router.post('/verify', restrictTo('buyer'), paymentController.verifyPayment);
router.get('/booking/:bookingId', paymentController.getPaymentByBooking);
router.post('/refund/:paymentId', restrictTo('admin'), paymentController.refundPayment);

module.exports = router;
