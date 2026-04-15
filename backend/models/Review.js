const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        vehicleId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Vehicle',
            required: true,
        },
        bookingId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Booking',
            required: true,
        },
        rating: {
            type: Number,
            required: [true, 'Rating is required'],
            min: [1, 'Rating must be at least 1'],
            max: [5, 'Rating cannot exceed 5'],
        },
        comment: {
            type: String,
            required: [true, 'Review comment is required'],
            maxlength: [500, 'Comment cannot exceed 500 characters'],
            trim: true,
        },
        images: [String],
        ownerReply: {
            comment: String,
            repliedAt: Date,
        },
    },
    { timestamps: true }
);

// One review per booking per user
reviewSchema.index({ userId: 1, bookingId: 1 }, { unique: true });
reviewSchema.index({ vehicleId: 1 });

// Update vehicle average rating after a review is saved
reviewSchema.post('save', async function () {
    const Vehicle = mongoose.model('Vehicle');
    const stats = await mongoose.model('Review').aggregate([
        { $match: { vehicleId: this.vehicleId } },
        {
            $group: {
                _id: '$vehicleId',
                avgRating: { $avg: '$rating' },
                totalReviews: { $sum: 1 },
            },
        },
    ]);

    if (stats.length > 0) {
        await Vehicle.findByIdAndUpdate(this.vehicleId, {
            averageRating: Math.round(stats[0].avgRating * 10) / 10,
            totalReviews: stats[0].totalReviews,
        });
    }
});

module.exports = mongoose.model('Review', reviewSchema);
