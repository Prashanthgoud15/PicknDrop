import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { vehicleAPI, bookingAPI, reviewAPI, adminAPI } from '../api/services';
import { useAuth } from '../context/AuthContext';
import Loader from '../components/Loader';
import PaymentModal from '../components/PaymentModal';
import toast from 'react-hot-toast';

/* ─── Star Rating ─────────────────────────── */
const Stars = ({ rating }) => (
    <span className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map(s => (
            <span key={s} className={`text-sm ${s <= Math.round(rating) ? 'text-yellow-400' : 'text-gray-200'}`}>★</span>
        ))}
    </span>
);

/* ─── Info Row ────────────────────────────── */
const InfoRow = ({ label, value }) => value ? (
    <div className="flex justify-between py-3 border-b border-gray-100 text-sm">
        <span className="text-gray-500 font-medium">{label}</span>
        <span className="font-semibold text-gray-900 capitalize">{value}</span>
    </div>
) : null;

export default function VehicleDetailPage() {
    const { id } = useParams();
    const { user, isAuthenticated } = useAuth();
    const navigate = useNavigate();

    const [vehicle, setVehicle] = useState(null);
    const [loading, setLoading] = useState(true);
    const [activeImage, setActiveImage] = useState(0);
    const [startDate, setStartDate] = useState(null);
    const [endDate, setEndDate] = useState(null);
    const [bookingLoading, setBookingLoading] = useState(false);
    const [pendingBooking, setPendingBooking] = useState(null);
    const [reviews, setReviews] = useState([]);
    const [reviewsLoading, setReviewsLoading] = useState(true);
    const [commissionRate, setCommissionRate] = useState(0.1);
    // Hold-status: whether another user has this vehicle reserved during payment
    const [holdStatus, setHoldStatus] = useState(null); // { isHeld, isOwnHold, minsLeft, secsLeft, expiresAt }
    const [holdCountdown, setHoldCountdown] = useState(0);

    useEffect(() => {
        vehicleAPI.getOne(id)
            .then(r => setVehicle(r.data.data.vehicle))
            .catch(() => { toast.error('Vehicle not found'); navigate('/vehicles'); })
            .finally(() => setLoading(false));
    }, [id, navigate]);

    useEffect(() => {
        if (!id) return;
        reviewAPI.getVehicleReviews(id)
            .then(r => setReviews(r.data.data || []))
            .catch(() => { })
            .finally(() => setReviewsLoading(false));
    }, [id]);

    useEffect(() => {
        adminAPI.getPublicStats()
            .then((res) => {
                const rate = res.data?.data?.commissionRate;
                if (Number.isFinite(rate)) {
                    setCommissionRate(rate);
                }
            })
            .catch(() => { });
    }, []);

    // ── Fetch & poll hold status every 20s ────────────────────────────────
    useEffect(() => {
        if (!id) return;
        const fetchHold = () => {
            vehicleAPI.getHoldStatus(id)
                .then(r => {
                    const data = r.data.data;
                    setHoldStatus(data);
                    if (data?.isHeld) setHoldCountdown(data.secsLeft || 0);
                })
                .catch(() => { });
        };
        fetchHold();
        const interval = setInterval(fetchHold, 20_000);
        return () => clearInterval(interval);
    }, [id]);

    // Live countdown tick for the "held by another user" banner
    useEffect(() => {
        if (!holdStatus?.isHeld || holdStatus?.isOwnHold) return;
        if (holdCountdown <= 0) return;
        const t = setInterval(() => setHoldCountdown(p => Math.max(0, p - 1)), 1000);
        return () => clearInterval(t);
    }, [holdStatus]);

    const calcAmount = () => {
        if (!startDate || !endDate || !vehicle) return { days: 0, base: 0, fee: 0, total: 0 };
        const start = new Date(startDate); start.setHours(0, 0, 0, 0);
        const end = new Date(endDate); end.setHours(23, 59, 59, 999);
        const days = Math.max(1, Math.ceil((end - start) / 86400000));
        const base = days * (vehicle.pricePerDay || vehicle.pricePerHour * 24 || 0);
        const fee = Math.round(base * commissionRate);
        return { days, base, fee, total: base + fee };
    };

    const { days, base, fee, total } = calcAmount();

    // Derive booked date intervals for DatePicker + conflict check
    const bookedIntervals = (vehicle?.availabilityDates || []).map(d => ({
        start: new Date(d.startDate),
        end: new Date(d.endDate),
    }));

    // Warn user if their selected dates overlap a confirmed booking
    const hasDateConflict = !!(startDate && endDate && bookedIntervals.some(
        ({ start, end }) => startDate <= end && endDate >= start
    ));

    // Has any future booking on this vehicle?
    const today = new Date();
    const hasUpcomingBooking = bookedIntervals.some(({ end }) => end >= today);

    const handleBook = async () => {
        if (!isAuthenticated) return navigate('/login');
        if (user?.role !== 'buyer') return toast.error('Only buyers can book vehicles');
        if (!startDate || !endDate) return toast.error('Please select pickup and return dates');

        // KYC gate — buyer must be verified before booking
        if (!user?.isVerified) {
            toast.error('🔒 Identity verification required to book', { duration: 4000 });
            navigate('/buyer/kyc');
            return;
        }

        // Normalize: start = beginning of selected day, end = end of selected day
        const normalizedStart = new Date(startDate);
        normalizedStart.setHours(0, 0, 0, 0);

        const normalizedEnd = new Date(endDate);
        normalizedEnd.setHours(23, 59, 59, 999); // Always end of day → guarantees end > start

        setBookingLoading(true);
        try {
            const res = await bookingAPI.create({
                vehicleId: id,
                startDate: normalizedStart,
                endDate: normalizedEnd,
                pickupAddress: vehicle?.location?.address || vehicle?.location?.city || 'N/A',
                pickupLng: vehicle?.location?.coordinates?.[0] || 80.2707,
                pickupLat: vehicle?.location?.coordinates?.[1] || 13.0827,
                dropAddress: vehicle?.location?.address || vehicle?.location?.city || 'N/A',
                dropLng: vehicle?.location?.coordinates?.[0] || 80.2707,
                dropLat: vehicle?.location?.coordinates?.[1] || 13.0827,
            });
            const createdBooking = res.data.data.booking;
            toast.success('Booking created! Proceed to payment 💳');
            // Show payment modal — attach vehicleId info for display
            setPendingBooking({ ...createdBooking, vehicleId: vehicle });
        } catch (err) {
            toast.error(err?.response?.data?.message || 'Booking failed');
        } finally { setBookingLoading(false); }
    };

    if (loading) return <Loader fullScreen text="Loading vehicle..." />;
    if (!vehicle) return null;

    const imgs = vehicle.images?.length ? vehicle.images : [null];
    const typeEmoji = { car: '🚗', bike: '🏍️', scooty: '🛵', suv: '🚐' }[vehicle.type?.toLowerCase()] || '🚗';

    return (
        <div className="bg-gray-50 min-h-screen pt-16">
            <div className="site-container py-6">

                {/* Breadcrumb */}
                <div className="flex items-center gap-2 text-sm text-gray-500 mb-6">
                    <Link to="/vehicles" className="hover:text-yellow-600 font-medium transition-colors">← All Vehicles</Link>
                    <span>/</span>
                    <span className="text-gray-900 font-semibold">{vehicle.vehicleName}</span>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

                    {/* ── Left: Images + Info ─────────────── */}
                    <div className="lg:col-span-2 space-y-6">

                        {/* Gallery */}
                        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                            <div className="aspect-video bg-gray-100 relative">
                                {imgs[activeImage] ? (
                                    <img src={imgs[activeImage]} alt={vehicle.vehicleName} className="w-full h-full object-cover" />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center text-6xl">{typeEmoji}</div>
                                )}
                                {vehicle.isActive && !hasUpcomingBooking && (
                                    <span className="absolute top-4 left-4 badge badge-green text-xs">● Available</span>
                                )}
                                {vehicle.isActive && hasUpcomingBooking && (
                                    <span className="absolute top-4 left-4 badge bg-orange-100 text-orange-700 text-xs">● Partially Booked</span>
                                )}
                                {!vehicle.isActive && (
                                    <span className="absolute top-4 left-4 badge bg-red-100 text-red-700 text-xs">● Unavailable</span>
                                )}
                            </div>

                            {/* Thumbnails */}
                            {imgs.length > 1 && (
                                <div className="flex gap-2 p-3 border-t border-gray-100 overflow-x-auto">
                                    {imgs.map((img, i) => (
                                        <button
                                            key={i}
                                            onClick={() => setActiveImage(i)}
                                            className={`w-16 h-12 rounded-lg shrink-0 overflow-hidden border-2 transition-all ${i === activeImage ? 'border-yellow-400' : 'border-gray-100'
                                                }`}
                                        >
                                            {img ? <img src={img} alt="" className="w-full h-full object-cover" /> : <div className="w-full h-full bg-gray-100 flex items-center justify-center text-xl">{typeEmoji}</div>}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Vehicle Info */}
                        <div className="bg-white rounded-xl border border-gray-200 p-6">
                            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-4">
                                <div>
                                    <h1 className="text-2xl font-black text-gray-900">{vehicle.vehicleName}</h1>
                                    {(vehicle.location?.city || vehicle.location?.address) && (
                                        <p className="text-sm text-gray-500 mt-1">📍 {vehicle.location?.city || vehicle.location?.address}</p>
                                    )}
                                </div>
                                <div className="text-right">
                                    <p className="text-3xl font-black text-gray-900">₹{vehicle.pricePerDay}</p>
                                    <p className="text-xs text-gray-400 font-medium">per day</p>
                                </div>
                            </div>

                            {/* Rating */}
                            {vehicle.averageRating > 0 && (
                                <div className="flex items-center gap-2 mb-5">
                                    <Stars rating={vehicle.averageRating} />
                                    <span className="text-sm font-bold text-gray-900">{vehicle.averageRating}</span>
                                    {(vehicle.totalReviews || vehicle.totalRatings) > 0 && (
                                        <span className="text-xs text-gray-400">({vehicle.totalReviews || vehicle.totalRatings} reviews)</span>
                                    )}
                                </div>
                            )}

                            {/* Specs */}
                            <div className="divide-y divide-gray-100">
                                <InfoRow label="Type" value={vehicle.type} />
                                <InfoRow label="Fuel" value={vehicle.fuelType} />
                                <InfoRow label="Seats" value={vehicle.seatingCapacity} />
                                <InfoRow label="Year" value={vehicle.yearOfManufacture} />
                                <InfoRow label="Transmission" value={vehicle.transmission} />
                                <InfoRow label="Brand" value={vehicle.brand} />
                            </div>

                            {/* Description */}
                            {vehicle.description && (
                                <div className="mt-4">
                                    <h3 className="font-bold text-gray-900 text-sm mb-2">About this vehicle</h3>
                                    <p className="text-sm text-gray-600 leading-relaxed">{vehicle.description}</p>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* ── Right: Booking Widget ─────────── */}
                    <div>
                        <div className="bg-white rounded-xl border border-gray-200 p-6 sticky top-20">
                            <h2 className="text-lg font-bold text-gray-900 mb-4">Book this vehicle</h2>

                            {/* ── Hold status banners ─────────────────────────── */}
                            {holdStatus?.isHeld && !holdStatus?.isOwnHold && (
                                <div className="mb-4 bg-amber-50 border border-amber-300 rounded-xl p-3.5 flex items-start gap-2.5">
                                    <span className="text-lg mt-0.5">⏳</span>
                                    <div>
                                        <p className="text-sm font-bold text-amber-800">Slot temporarily reserved</p>
                                        <p className="text-xs text-amber-700 mt-0.5">
                                            Another user is completing payment.
                                            {holdCountdown > 0 && (
                                                <> Available in <span className="font-black">{Math.floor(holdCountdown / 60)}:{String(holdCountdown % 60).padStart(2, '0')}</span> if they don&apos;t pay.</>
                                            )}
                                        </p>
                                        <p className="text-xs text-amber-600 mt-1">You can select dates and we&apos;ll confirm if it becomes free.</p>
                                    </div>
                                </div>
                            )}

                            <div className="space-y-4">
                                {/* Pickup Date */}
                                <div>
                                    <p className="form-label">Pick-up Date</p>
                                    <DatePicker
                                        selected={startDate}
                                        onChange={d => setStartDate(d)}
                                        minDate={new Date()}
                                        excludeDateIntervals={bookedIntervals}
                                        dateFormat="dd MMM yyyy"
                                        placeholderText="Select date"
                                        className="form-input"
                                    />
                                </div>

                                {/* Return Date */}
                                <div>
                                    <p className="form-label">Return Date</p>
                                    <DatePicker
                                        selected={endDate}
                                        onChange={d => setEndDate(d)}
                                        minDate={startDate || new Date()}
                                        excludeDateIntervals={bookedIntervals}
                                        dateFormat="dd MMM yyyy"
                                        placeholderText="Select date"
                                        className="form-input"
                                    />
                                </div>

                                {/* Price Breakdown */}
                                {days > 0 && (
                                    <div className="bg-gray-50 rounded-xl p-4 space-y-2 border border-gray-100">
                                        <div className="flex justify-between text-sm">
                                            <span className="text-gray-600">₹{vehicle.pricePerDay} × {days} day{days > 1 ? 's' : ''}</span>
                                            <span className="font-semibold">₹{base}</span>
                                        </div>
                                        <div className="flex justify-between text-sm">
                                            <span className="text-gray-600">Service fee ({Math.round(commissionRate * 100)}%)</span>
                                            <span className="font-semibold">₹{fee}</span>
                                        </div>
                                        <div className="flex justify-between text-sm font-black pt-2 border-t border-gray-200">
                                            <span>Total</span>
                                            <span className="text-yellow-600">₹{total}</span>
                                        </div>
                                    </div>
                                )}

                                {/* Date conflict warning */}
                                {hasDateConflict && (
                                    <div className="bg-red-50 border border-red-200 rounded-xl p-3 flex items-start gap-2">
                                        <span className="text-red-500 text-base mt-0.5">⚠️</span>
                                        <div>
                                            <p className="text-xs font-bold text-red-700">Dates already booked</p>
                                            <p className="text-xs text-red-600 mt-0.5">These dates overlap an existing booking. Please choose different dates.</p>
                                        </div>
                                    </div>
                                )}

                                {/* Book Button */}
                                {vehicle.isActive ? (
                                    <button
                                        onClick={handleBook}
                                        disabled={bookingLoading || hasDateConflict}
                                        className="btn-primary w-full py-3.5 text-base disabled:opacity-60"
                                    >
                                        {bookingLoading
                                            ? 'Confirming...'
                                            : holdStatus?.isHeld && !holdStatus?.isOwnHold
                                                ? (days > 0 ? `Try booking for ₹${total}` : 'Pick dates to book')
                                                : (days > 0 ? `Book for ₹${total}` : 'Pick dates to book')}
                                    </button>
                                ) : (
                                    <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-center">
                                        <p className="text-red-600 font-bold text-sm">Not Available</p>
                                        <p className="text-red-500 text-xs mt-1">Check back later</p>
                                    </div>
                                )}

                                {!isAuthenticated && (
                                    <p className="text-center text-xs text-gray-500">
                                        <Link to="/login" className="text-yellow-600 font-bold hover:underline">Login</Link> required to book
                                    </p>
                                )}
                            </div>

                            {/* Trust badges */}
                            <div className="mt-5 pt-4 border-t border-gray-100">
                                <div className="space-y-2">
                                    {['Free cancellation', 'Secure payment via Razorpay', '24/7 customer support'].map(t => (
                                        <div key={t} className="flex items-center gap-2 text-xs text-gray-500">
                                            <span className="text-yellow-500 font-bold">✓</span> {t}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>

                </div>
            </div>

            {/* ── Reviews Section ──────────────────────── */}
            <div className="site-container pb-12">
                <div className="bg-white rounded-2xl border border-gray-200 p-6">
                    <div className="flex items-center justify-between mb-6">
                        <div>
                            <h2 className="text-xl font-black text-slate-900">Customer Reviews</h2>
                            <p className="text-sm text-slate-500 mt-0.5">
                                {reviews.length} review{reviews.length !== 1 ? 's' : ''}
                                {vehicle.averageRating ? ` · ★ ${vehicle.averageRating.toFixed(1)} avg` : ''}
                            </p>
                        </div>
                        {vehicle.averageRating > 0 && (
                            <div className="text-right">
                                <p className="text-4xl font-black text-slate-900">{vehicle.averageRating?.toFixed(1)}</p>
                                <Stars rating={vehicle.averageRating} />
                            </div>
                        )}
                    </div>

                    {reviewsLoading ? (
                        <div className="flex justify-center py-8">
                            <div className="w-8 h-8 border-3 border-yellow-400 border-t-transparent rounded-full animate-spin" />
                        </div>
                    ) : reviews.length === 0 ? (
                        <div className="text-center py-12 text-slate-400">
                            <div className="text-4xl mb-2">⭐</div>
                            <p className="font-bold text-slate-600">No reviews yet</p>
                            <p className="text-sm mt-1">Be the first to review this vehicle after your trip!</p>
                        </div>
                    ) : (
                        <div className="space-y-5">
                            {reviews.map(r => (
                                <div key={r._id} className="border-b border-slate-100 pb-5 last:border-0 last:pb-0">
                                    <div className="flex items-start gap-3">
                                        {/* Avatar */}
                                        <div className="w-10 h-10 rounded-full bg-slate-200 overflow-hidden shrink-0">
                                            {r.userId?.profileImage
                                                ? <img src={r.userId.profileImage} alt="" className="w-full h-full object-cover" />
                                                : <div className="w-full h-full flex items-center justify-center text-lg font-bold text-slate-600">{r.userId?.name?.[0]?.toUpperCase() || '?'}</div>}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <p className="font-bold text-slate-900 text-sm">{r.userId?.name || 'Anonymous'}</p>
                                                <Stars rating={r.rating} />
                                                <span className="text-xs text-slate-400">{new Date(r.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
                                            </div>
                                            <p className="text-sm text-slate-600 mt-1 leading-relaxed">{r.comment}</p>

                                            {/* Review images */}
                                            {r.images?.length > 0 && (
                                                <div className="flex gap-2 mt-2 flex-wrap">
                                                    {r.images.map((img, i) => (
                                                        <img key={i} src={img} alt="" className="w-16 h-16 rounded-lg object-cover border border-slate-100" />
                                                    ))}
                                                </div>
                                            )}

                                            {/* Owner Reply */}
                                            {r.ownerReply?.comment && (
                                                <div className="mt-3 pl-3 border-l-2 border-yellow-400 bg-yellow-50 rounded-r-xl p-3">
                                                    <p className="text-xs font-bold text-yellow-700 mb-1">🚗 Owner replied</p>
                                                    <p className="text-xs text-slate-600">{r.ownerReply.comment}</p>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Payment Modal — shown after booking is created */}
            {pendingBooking && (
                <PaymentModal
                    booking={pendingBooking}
                    onClose={() => setPendingBooking(null)}
                    onSuccess={() => {
                        setPendingBooking(null);
                        navigate('/buyer/bookings');
                    }}
                />
            )}
        </div>
    );
}
