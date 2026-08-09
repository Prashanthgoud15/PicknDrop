const Vehicle = require('../models/Vehicle');
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/apiResponse');

// ------- CREATE VEHICLE (Renter) -------
exports.createVehicle = catchAsync(async (req, res, next) => {
    const {
        vehicleName, brand, type, fuelType, transmission, seatingCapacity,
        pricePerHour, pricePerDay, description, features, yearOfManufacture,
        registrationNumber, locationAddress, locationCity, locationState,
        locationPincode, locationLng, locationLat,
    } = req.body;

    // Process uploaded images from Cloudinary
    const images = req.files ? req.files.map((f) => f.path) : [];
    if (images.length === 0) {
        return next(new AppError('Please upload at least one vehicle image', 400));
    }

    const vehicle = await Vehicle.create({
        ownerId: req.user._id,
        vehicleName,
        brand,
        type,
        fuelType,
        transmission,
        seatingCapacity,
        pricePerHour: parseFloat(pricePerHour),
        pricePerDay: pricePerDay ? parseFloat(pricePerDay) : parseFloat(pricePerHour) * 24 * 0.8,
        description,
        features: features ? JSON.parse(features) : [],
        yearOfManufacture,
        registrationNumber,
        images,
        location: {
            type: 'Point',
            coordinates: [parseFloat(locationLng), parseFloat(locationLat)],
            address: locationAddress,
            city: locationCity,
            state: locationState,
            pincode: locationPincode,
        },
        isApproved: false,
    });

    sendSuccess(res, 201, 'Vehicle listed successfully! Awaiting admin approval.', { vehicle });
});

// ------- GET ALL APPROVED VEHICLES (Public) -------
exports.getAllVehicles = catchAsync(async (req, res, next) => {
    const {
        type, fuelType, transmission, minPrice, maxPrice,
        city, page = 1, limit = 12, sortBy = 'createdAt',
        order = 'desc', search, lat, lng, radius = 50,
    } = req.query;

    const filter = { isApproved: true, isActive: true };

    // Type and fuel filters
    if (type) filter.type = type;
    if (fuelType) filter.fuelType = fuelType;
    if (transmission) filter.transmission = transmission;
    if (city) filter['location.city'] = { $regex: city, $options: 'i' };

    // Price range
    if (minPrice || maxPrice) {
        filter.pricePerDay = {};
        if (minPrice) filter.pricePerDay.$gte = parseFloat(minPrice);
        if (maxPrice) filter.pricePerDay.$lte = parseFloat(maxPrice);
    }

    // Text search on name, brand, description, city, state, pincode, address
    if (search) {
        // If it looks like a pincode (all digits, 6 chars), prioritise pincode match
        const isPincode = /^\d{4,6}$/.test(search.trim());
        filter.$or = [
            { vehicleName: { $regex: search, $options: 'i' } },
            { brand: { $regex: search, $options: 'i' } },
            { description: { $regex: search, $options: 'i' } },
            { 'location.city': { $regex: search, $options: 'i' } },
            { 'location.state': { $regex: search, $options: 'i' } },
            { 'location.address': { $regex: search, $options: 'i' } },
            ...(isPincode ? [{ 'location.pincode': search.trim() }] : [
                { 'location.pincode': { $regex: search, $options: 'i' } },
            ]),
        ];
    }

    // Geospatial search: nearby vehicles
    let geoQuery = null;
    if (lat && lng) {
        geoQuery = {
            location: {
                $near: {
                    $geometry: { type: 'Point', coordinates: [parseFloat(lng), parseFloat(lat)] },
                    $maxDistance: parseFloat(radius) * 1000, // Convert km to meters
                },
            },
        };
        Object.assign(filter, geoQuery);
    }

    // Date availability filter: exclude vehicles that are fully booked for the requested period
    const { startDate, endDate } = req.query;
    if (startDate && endDate) {
        const qStart = new Date(startDate);
        const qEnd = new Date(endDate);
        filter.availabilityDates = {
            $not: {
                $elemMatch: {
                    startDate: { $lte: qEnd },
                    endDate: { $gte: qStart },
                },
            },
        };
    }

    // Sort
    const sortOptions = {};
    if (['price', 'pricePerDay', 'pricePerHour'].includes(sortBy)) sortOptions.pricePerDay = order === 'asc' ? 1 : -1;
    else if (['rating', 'averageRating'].includes(sortBy)) sortOptions.averageRating = order === 'asc' ? 1 : -1;
    else sortOptions.createdAt = -1;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await Vehicle.countDocuments(filter);

    const vehicles = await Vehicle.find(filter)
        .populate('ownerId', 'name profileImage isVerified')
        .sort(sortOptions)
        .skip(skip)
        .limit(parseInt(limit))
        .lean();

    sendSuccess(res, 200, 'Vehicles fetched', vehicles, {
        total,
        page: parseInt(page),
        pages: Math.ceil(total / parseInt(limit)),
        limit: parseInt(limit),
    });
});

// ------- GET SINGLE VEHICLE -------
exports.getVehicle = catchAsync(async (req, res, next) => {
    const vehicle = await Vehicle.findById(req.params.id)
        .populate('ownerId', 'name profileImage phone isVerified createdAt')
        .lean();

    if (!vehicle) {
        return next(new AppError('Vehicle not found', 404));
    }

    sendSuccess(res, 200, 'Vehicle fetched', { vehicle });
});

// ------- GET MY VEHICLES (Renter) -------
exports.getMyVehicles = catchAsync(async (req, res, next) => {
    const vehicles = await Vehicle.find({ ownerId: req.user._id }).sort('-createdAt');
    sendSuccess(res, 200, 'Your vehicles fetched', { vehicles });
});

// ------- UPDATE VEHICLE (Renter - own vehicle only) -------
exports.updateVehicle = catchAsync(async (req, res, next) => {
    const vehicle = await Vehicle.findById(req.params.id);
    if (!vehicle) return next(new AppError('Vehicle not found', 404));

    if (vehicle.ownerId.toString() !== req.user._id.toString()) {
        return next(new AppError('You are not authorized to edit this vehicle', 403));
    }

    const {
        vehicleName, brand, type, fuelType, transmission, seatingCapacity,
        pricePerHour, pricePerDay, description, features, yearOfManufacture,
        registrationNumber, locationAddress, locationCity, locationState, locationPincode, locationLng, locationLat,
    } = req.body;

    const updates = {};
    if (vehicleName) updates.vehicleName = vehicleName;
    if (brand) updates.brand = brand;
    if (type) updates.type = type;
    if (fuelType) updates.fuelType = fuelType;
    if (transmission) updates.transmission = transmission;
    if (seatingCapacity) updates.seatingCapacity = seatingCapacity;
    if (pricePerHour) updates.pricePerHour = parseFloat(pricePerHour);
    if (pricePerDay) updates.pricePerDay = parseFloat(pricePerDay);
    if (description) updates.description = description;
    if (features) updates.features = JSON.parse(features);
    if (yearOfManufacture) updates.yearOfManufacture = yearOfManufacture;
    if (registrationNumber) updates.registrationNumber = registrationNumber;

    if (locationLng && locationLat) {
        updates.location = {
            type: 'Point',
            coordinates: [parseFloat(locationLng), parseFloat(locationLat)],
            address: locationAddress,
            city: locationCity,
            state: locationState,
            pincode: locationPincode,
        };
    }

    // Add new images if uploaded
    if (req.files && req.files.length > 0) {
        const newImages = req.files.map((f) => f.path);
        updates.images = [...vehicle.images, ...newImages];
    }

    // Reset approval when key fields change
    if (type || brand || vehicleName) updates.isApproved = false;

    const updated = await Vehicle.findByIdAndUpdate(req.params.id, updates, {
        new: true,
        runValidators: true,
    });

    sendSuccess(res, 200, 'Vehicle updated. Re-approval may be needed.', { vehicle: updated });
});

// ------- DELETE VEHICLE (Renter) -------
exports.deleteVehicle = catchAsync(async (req, res, next) => {
    const vehicle = await Vehicle.findById(req.params.id);
    if (!vehicle) return next(new AppError('Vehicle not found', 404));

    if (vehicle.ownerId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
        return next(new AppError('You are not authorized to delete this vehicle', 403));
    }

    await Vehicle.findByIdAndDelete(req.params.id);
    sendSuccess(res, 200, 'Vehicle deleted successfully');
});

// ------- REMOVE VEHICLE IMAGE -------
exports.removeVehicleImage = catchAsync(async (req, res, next) => {
    const { id } = req.params;
    const { imageUrl } = req.body;

    const vehicle = await Vehicle.findById(id);
    if (!vehicle) return next(new AppError('Vehicle not found', 404));
    if (vehicle.ownerId.toString() !== req.user._id.toString()) {
        return next(new AppError('Unauthorized', 403));
    }

    vehicle.images = vehicle.images.filter((img) => img !== imageUrl);
    await vehicle.save();

    sendSuccess(res, 200, 'Image removed', { images: vehicle.images });
});

// ------- CHECK VEHICLE AVAILABILITY -------
exports.checkAvailability = catchAsync(async (req, res, next) => {
    const { startDate, endDate } = req.query;
    const vehicle = await Vehicle.findById(req.params.id).select('availabilityDates');

    if (!vehicle) return next(new AppError('Vehicle not found', 404));

    const qStart = new Date(startDate);
    const qEnd = new Date(endDate);

    const isBooked = vehicle.availabilityDates.some((booking) => {
        return (
            (qStart >= booking.startDate && qStart <= booking.endDate) ||
            (qEnd >= booking.startDate && qEnd <= booking.endDate) ||
            (qStart <= booking.startDate && qEnd >= booking.endDate)
        );
    });

    sendSuccess(res, 200, isBooked ? 'Vehicle not available for selected dates' : 'Vehicle is available', {
        available: !isBooked,
        bookedDates: vehicle.availabilityDates,
    });
});
