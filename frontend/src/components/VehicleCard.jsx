import { Link } from 'react-router-dom';

const VehicleCard = ({ vehicle, isHeld = false }) => {
    if (!vehicle) return null;

    const {
        _id,
        vehicleName = 'Vehicle',
        brand = '',
        type = 'car',
        pricePerDay = 0,
        pricePerHour = 0,
        images = [],
        location = {},
        averageRating = 0,
        totalRatings = 0,
        totalReviews = 0,
        isActive = true,
        fuelType = '',
        seatingCapacity = null,
        availabilityDates = [],
    } = vehicle;

    const displayName = [brand, vehicleName].filter(Boolean).join(' ');
    const cityLocation = location?.city || location?.address || '';
    const effectivePrice = pricePerDay || Math.round((pricePerHour || 0) * 24);
    const img = images?.[0] || null;

    // isHeld can come from a parent prop OR from the vehicle document itself
    const held = isHeld || vehicle?.isHeld || false;

    // Check if vehicle has any future/ongoing confirmed booking
    const today = new Date();
    const isCurrentlyBooked = !held && availabilityDates?.some(
        d => d.startDate && d.endDate && new Date(d.endDate) >= today
    );

    const typeEmoji = {
        car: '🚗',
        bike: '🏍️',
        scooty: '🛵',
        suv: '🚙',
        van: '🚐',
        truck: '🚚',
        ev: '⚡',
    }[type?.toLowerCase()] || '🚗';

    return (
        <Link to={`/vehicles/${_id}`} className="group card flex flex-col hover-lift overflow-hidden">
            {/* Image */}
            <div className="relative aspect-16/10 bg-gray-100 overflow-hidden">
                {img ? (
                    <img
                        src={img}
                        alt={displayName}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        loading="lazy"
                    />
                ) : (
                    <div className="w-full h-full flex items-center justify-center text-5xl bg-gray-100">
                        {typeEmoji}
                    </div>
                )}

                {/* Availability / Hold badge */}
                {held ? (
                    <span className="absolute top-3 left-3 badge text-xs bg-amber-100 text-amber-700 border border-amber-200">
                        ⏳ Being Booked
                    </span>
                ) : isCurrentlyBooked ? (
                    <span className="absolute top-3 left-3 badge text-xs bg-orange-100 text-orange-700 border border-orange-200">
                        ● Partially Booked
                    </span>
                ) : isActive ? (
                    <span className="absolute top-3 left-3 badge text-xs badge-green">
                        ● Available
                    </span>
                ) : (
                    <span className="absolute top-3 left-3 badge text-xs bg-red-100 text-red-700">
                        ● Unavailable
                    </span>
                )}

                {/* Type chip */}
                <span className="absolute top-3 right-3 badge badge-gray">
                    {typeEmoji} {type}
                </span>
            </div>

            {/* Body */}
            <div className="p-4 flex flex-col flex-1">
                <h3 className="font-bold text-gray-900 text-base leading-snug mb-1 line-clamp-1 group-hover:text-yellow-600 transition-colors">
                    {displayName}
                </h3>

                {/* Meta */}
                <div className="flex items-center gap-3 text-xs text-gray-500 font-medium mb-3">
                    {cityLocation && (
                        <span className="flex items-center gap-1">
                            📍 {cityLocation}
                        </span>
                    )}
                    {fuelType && <span>⛽ {fuelType}</span>}
                    {seatingCapacity && <span>💺 {seatingCapacity}</span>}
                </div>

                {/* Footer */}
                <div className="mt-auto flex items-center justify-between pt-3 border-t border-gray-100">
                    {/* Rating */}
                    <div className="flex items-center gap-1">
                        <span className="text-yellow-400 text-sm">★</span>
                        <span className="text-sm font-bold text-gray-900">
                            {averageRating > 0 ? averageRating.toFixed(1) : 'New'}
                        </span>
                        {(totalReviews || totalRatings) > 0 && (
                            <span className="text-xs text-gray-400">({totalReviews || totalRatings})</span>
                        )}
                    </div>

                    {/* Price */}
                    <div className="text-right">
                        <span className="text-lg font-black text-gray-900">₹{effectivePrice.toLocaleString('en-IN')}</span>
                        <span className="text-xs text-gray-400 font-medium">/day</span>
                    </div>
                </div>
            </div>
        </Link>
    );
};

export default VehicleCard;
