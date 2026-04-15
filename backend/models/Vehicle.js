const mongoose = require('mongoose');

const vehicleSchema = new mongoose.Schema(
    {
        ownerId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        vehicleName: {
            type: String,
            required: [true, 'Vehicle name is required'],
            trim: true,
        },
        brand: {
            type: String,
            required: [true, 'Brand is required'],
            trim: true,
        },
        type: {
            type: String,
            enum: ['bike', 'car', 'scooty', 'truck', 'van', 'suv'],
            required: [true, 'Vehicle type is required'],
        },
        fuelType: {
            type: String,
            enum: ['petrol', 'diesel', 'electric', 'cng', 'hybrid'],
            required: [true, 'Fuel type is required'],
        },
        transmission: {
            type: String,
            enum: ['manual', 'automatic'],
            default: 'manual',
        },
        seatingCapacity: {
            type: Number,
            min: 1,
            max: 50,
            default: 4,
        },
        pricePerHour: {
            type: Number,
            required: [true, 'Price per hour is required'],
            min: [1, 'Price must be greater than 0'],
        },
        pricePerDay: {
            type: Number,
        },
        location: {
            type: {
                type: String,
                enum: ['Point'],
                default: 'Point',
            },
            coordinates: {
                type: [Number], // [longitude, latitude]
                required: true,
            },
            address: {
                type: String,
                required: [true, 'Location address is required'],
            },
            city: String,
            state: String,
            pincode: String,
        },
        description: {
            type: String,
            maxlength: [1000, 'Description cannot exceed 1000 characters'],
        },
        images: [
            {
                type: String,
            },
        ],
        features: [String], // AC, GPS, Bluetooth, etc.
        isApproved: {
            type: Boolean,
            default: false,
        },
        isActive: {
            type: Boolean,
            default: true,
        },
        availabilityDates: [
            {
                // Dates when vehicle is UNAVAILABLE (booked)
                startDate: Date,
                endDate: Date,
                bookingId: {
                    type: mongoose.Schema.Types.ObjectId,
                    ref: 'Booking',
                },
            },
        ],
        averageRating: {
            type: Number,
            default: 0,
            min: 0,
            max: 5,
        },
        totalReviews: {
            type: Number,
            default: 0,
        },
        totalBookings: {
            type: Number,
            default: 0,
        },
        yearOfManufacture: {
            type: Number,
            min: 2000,
            max: new Date().getFullYear(),
        },
        registrationNumber: {
            type: String,
            trim: true,
        },
    },
    { timestamps: true }
);

// Geospatial index for location-based queries
vehicleSchema.index({ location: '2dsphere' });
vehicleSchema.index({ type: 1, fuelType: 1, isApproved: 1 });
vehicleSchema.index({ ownerId: 1 });

module.exports = mongoose.model('Vehicle', vehicleSchema);
