const express = require('express');
const router = express.Router();
const reviewController = require('../controllers/reviewController');
const { protect, restrictTo } = require('../middleware/auth');
const { uploadVehicle } = require('../config/cloudinary');

// Public
router.get('/vehicle/:vehicleId', reviewController.getVehicleReviews);

// Protected
router.use(protect);
router.post('/', restrictTo('buyer'), uploadVehicle.array('images', 3), reviewController.createReview);
router.delete('/:id', restrictTo('buyer', 'admin'), reviewController.deleteReview);
router.patch('/:id/reply', restrictTo('renter'), reviewController.replyToReview);

module.exports = router;
