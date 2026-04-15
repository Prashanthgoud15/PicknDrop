const express = require('express');
const router = express.Router();
const vehicleController = require('../controllers/vehicleController');
const bookingController = require('../controllers/bookingController');
const { protect, restrictTo, optionalAuth } = require('../middleware/auth');
const { uploadVehicle } = require('../config/cloudinary');

// Public routes
router.get('/', optionalAuth, vehicleController.getAllVehicles);
router.get('/:id', optionalAuth, vehicleController.getVehicle);
router.get('/:id/availability', vehicleController.checkAvailability);
// Shows active payment hold status for a vehicle (optionalAuth so own-hold detection works)
router.get('/:vehicleId/hold-status', optionalAuth, bookingController.getVehicleHoldStatus);

// Protected routes
router.use(protect);

// Renter routes
router.post(
    '/',
    restrictTo('renter'),
    uploadVehicle.array('images', 10),
    vehicleController.createVehicle
);
router.get('/renter/my-vehicles', restrictTo('renter'), vehicleController.getMyVehicles);
router.patch(
    '/:id',
    restrictTo('renter', 'admin'),
    uploadVehicle.array('images', 10),
    vehicleController.updateVehicle
);
router.delete('/:id', restrictTo('renter', 'admin'), vehicleController.deleteVehicle);
router.patch('/:id/remove-image', restrictTo('renter'), vehicleController.removeVehicleImage);

module.exports = router;
