import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { bookingAPI, paymentAPI } from '../../../api/services';
import PaymentModal from '../../../components/PaymentModal';
import WriteReviewModal from '../../../components/WriteReviewModal';
import toast from 'react-hot-toast';

const loadRazorpay = () =>
    new Promise((resolve) => {
        if (window.Razorpay) return resolve(true);
        const script = document.createElement('script');
        script.src = 'https://checkout.razorpay.com/v1/checkout.js';
        script.onload = () => resolve(true);
        script.onerror = () => resolve(false);
        document.body.appendChild(script);
    });

const STATUS = {
    pending: { bg: 'bg-amber-100 text-amber-700', dot: 'bg-amber-400', label: 'Pending' },
    confirmed: { bg: 'bg-blue-100 text-blue-700', dot: 'bg-blue-400', label: 'Confirmed' },
    approved: { bg: 'bg-blue-100 text-blue-700', dot: 'bg-blue-400', label: 'Confirmed' },
    active: { bg: 'bg-indigo-100 text-indigo-700', dot: 'bg-indigo-400', label: 'Active' },
    overdue: { bg: 'bg-red-100 text-red-700', dot: 'bg-red-500', label: 'Overdue' },
    completed: { bg: 'bg-emerald-100 text-emerald-700', dot: 'bg-emerald-400', label: 'Completed' },
    cancelled: { bg: 'bg-red-100 text-red-500', dot: 'bg-red-400', label: 'Cancelled' },
    rejected: { bg: 'bg-slate-100 text-slate-500', dot: 'bg-slate-400', label: 'Rejected' },
};

const fmt = (d) => d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
const calcDays = (s, e) => Math.max(1, Math.ceil((new Date(e) - new Date(s)) / 86400000));

/* ─── Payment Countdown ────────────────────── */
const PaymentCountdown = ({ paymentDeadline, onExpired }) => {
    const getSecsLeft = () => Math.max(0, Math.floor((new Date(paymentDeadline) - Date.now()) / 1000));
    const [secs, setSecs] = useState(getSecsLeft);
    const firedRef = useRef(false);

    useEffect(() => {
        if (secs <= 0) return;
        const id = setInterval(() => setSecs(p => Math.max(0, p - 1)), 1000);
        return () => clearInterval(id);
    }, []); // eslint-disable-line

    useEffect(() => {
        if (secs === 0 && !firedRef.current) {
            firedRef.current = true;
            onExpired?.();
        }
    }, [secs]); // eslint-disable-line

    if (secs <= 0) return (
        <span className="text-[10px] font-bold text-red-500">⏰ Slot expired</span>
    );

    const m = Math.floor(secs / 60);
    const s = secs % 60;
    const isUrgent = secs <= 120;

    return (
        <span className={`text-[10px] font-bold ${isUrgent ? 'text-red-500 animate-pulse' : 'text-amber-600'}`}>
            ⏱ {String(m).padStart(2, '0')}:{String(s).padStart(2, '0')} left to pay
        </span>
    );
};

/* ─── Single Booking Card ──────────────────── */
const BookingCard = ({ booking, onCancel, onPay, onReview, onExtensionUpdate }) => {
    const [cancelling, setCancelling] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);
    const [requestingExt, setRequestingExt] = useState(false);
    const [payingExt, setPayingExt] = useState(false);
    const [sendingReturnRequest, setSendingReturnRequest] = useState(false);

    const st = STATUS[booking.bookingStatus] || STATUS.pending;
    const d = calcDays(booking.startDate, booking.endDate);
    const canCancel = ['pending', 'confirmed', 'approved'].includes(booking.bookingStatus);
    const needsPayment = booking.paymentStatus === 'pending' || booking.paymentStatus === 'unpaid';
    const canReview = booking.bookingStatus === 'completed' && !booking.hasReviewed;
    const isLateReturn = ['active', 'overdue'].includes(booking.bookingStatus) && new Date() > new Date(booking.endDate);
    const extension = booking.extensionRequest;
    const returnRequest = booking.returnRequest;
    const hasPendingExtension = extension?.status === 'pending';
    const canRequestExtension = ['approved', 'active', 'overdue'].includes(booking.bookingStatus)
        && booking.paymentStatus === 'paid'
        && !hasPendingExtension;
    const canPayExtension = extension?.status === 'approved'
        && (extension?.additionalAmount || 0) > 0
        && extension?.paymentStatus === 'pending';

    const handleCancel = async () => {
        setCancelling(true);
        try {
            await bookingAPI.cancel(booking._id, { reason: 'Cancelled by buyer' });
            toast.success('Booking cancelled');
            onCancel(booking._id);
        } catch (err) {
            toast.error(err?.response?.data?.message || 'Failed to cancel');
        } finally {
            setCancelling(false);
            setShowConfirm(false);
        }
    };

    const handleRequestExtension = async () => {
        const currentEnd = new Date(booking.endDate);
        const suggested = new Date(currentEnd);
        suggested.setDate(suggested.getDate() + 1);

        const dateInput = window.prompt(
            'Enter new return date (YYYY-MM-DD)',
            suggested.toISOString().slice(0, 10)
        );
        if (!dateInput) return;

        const requestedEndDate = new Date(dateInput);
        if (Number.isNaN(requestedEndDate.getTime())) {
            toast.error('Invalid date format. Use YYYY-MM-DD');
            return;
        }

        const reason = window.prompt('Reason for extension (optional)', 'Need extra time') || '';

        setRequestingExt(true);
        try {
            const res = await bookingAPI.requestExtension(booking._id, {
                requestedEndDate,
                reason,
            });
            toast.success('Extension request sent to owner');
            onExtensionUpdate(res.data.data.booking);
        } catch (err) {
            toast.error(err?.response?.data?.message || 'Extension request failed');
        } finally {
            setRequestingExt(false);
        }
    };

    const handlePayExtension = async () => {
        setPayingExt(true);
        try {
            const sdkReady = await loadRazorpay();
            if (!sdkReady) {
                toast.error('Razorpay SDK failed to load');
                setPayingExt(false);
                return;
            }

            const orderRes = await paymentAPI.createExtensionOrder({ bookingId: booking._id });
            const { orderId, amount, currency, keyId, prefill } = orderRes.data.data;

            const options = {
                key: keyId,
                amount,
                currency,
                name: 'Pick n Drop',
                description: `Extension payment for ${booking.vehicleId?.vehicleName || 'booking'}`,
                order_id: orderId,
                prefill: {
                    name: prefill?.name || '',
                    email: prefill?.email || '',
                    contact: prefill?.contact || '',
                },
                theme: { color: '#4f46e5' },
                modal: {
                    ondismiss: () => setPayingExt(false),
                },
                handler: async (response) => {
                    try {
                        await paymentAPI.verifyPayment({
                            razorpay_order_id: response.razorpay_order_id,
                            razorpay_payment_id: response.razorpay_payment_id,
                            razorpay_signature: response.razorpay_signature,
                        });

                        const updatedBooking = {
                            ...booking,
                            extensionRequest: {
                                ...booking.extensionRequest,
                                paymentStatus: 'paid',
                                paymentOrderId: response.razorpay_order_id,
                                paymentId: response.razorpay_payment_id,
                                paymentPaidAt: new Date().toISOString(),
                            },
                        };
                        onExtensionUpdate(updatedBooking);
                        toast.success('Extension payment successful');
                    } catch (err) {
                        toast.error(err?.response?.data?.message || 'Extension payment verification failed');
                    } finally {
                        setPayingExt(false);
                    }
                },
            };

            const rzp = new window.Razorpay(options);
            rzp.open();
        } catch (err) {
            toast.error(err?.response?.data?.message || 'Failed to initiate extension payment');
            setPayingExt(false);
        }
    };

    const handleReturnRequest = async () => {
        const message = window.prompt(
            'Optional note for the owner',
            'The ride is finished. Please confirm the return when you inspect the vehicle.'
        ) || '';

        setSendingReturnRequest(true);
        try {
            const res = await bookingAPI.requestReturn(booking._id, { message });
            toast.success('Return request sent to owner');
            onExtensionUpdate(res.data.data.booking);
        } catch (err) {
            toast.error(err?.response?.data?.message || 'Failed to send return request');
        } finally {
            setSendingReturnRequest(false);
        }
    };

    return (
        <motion.div layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.97 }}
            className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden hover:shadow-md transition-all">

            {/* ── Payment urgency banner ──────────────────────────────── */}
            {needsPayment && !['cancelled', 'rejected'].includes(booking.bookingStatus) && booking.paymentDeadline && new Date(booking.paymentDeadline) > new Date() && (
                <div className="bg-amber-50 border-b border-amber-200 px-4 py-2.5 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <span className="text-base">⚡</span>
                        <div>
                            <p className="text-xs font-black text-amber-800">Complete payment to confirm your slot!</p>
                            <PaymentCountdown paymentDeadline={booking.paymentDeadline} />
                        </div>
                    </div>
                    <button onClick={() => onPay(booking)}
                        className="text-xs font-black px-3 py-1.5 rounded-lg bg-amber-500 text-white hover:bg-amber-400 transition-all shrink-0">
                        Pay Now →
                    </button>
                </div>
            )}

            <div className="flex flex-col sm:flex-row">
                {/* Vehicle image */}
                <div className="sm:w-44 h-44 sm:h-auto bg-slate-100 shrink-0 relative overflow-hidden">
                    {booking.vehicleId?.images?.[0]
                        ? <img src={booking.vehicleId.images[0]} alt="" className="w-full h-full object-cover" />
                        : <div className="w-full h-full flex items-center justify-center text-5xl">🚗</div>}
                    <span className={`absolute top-3 left-3 text-[10px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1.5 ${st.bg}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${st.dot} animate-pulse`} />
                        {st.label}
                    </span>
                </div>

                <div className="flex-1 p-5">
                    <div className="flex items-start justify-between gap-2 mb-3">
                        <div>
                            <h3 className="font-bold text-slate-900 text-base leading-tight">
                                {booking.vehicleId?.brand} {booking.vehicleId?.vehicleName}
                            </h3>
                            <p className="text-xs text-slate-400 mt-0.5 capitalize">
                                {booking.vehicleId?.type} · {booking.vehicleId?.fuelType}
                            </p>
                        </div>
                        <div className="text-right shrink-0">
                            <p className="text-xl font-black text-slate-900">₹{(booking.totalAmount || 0).toLocaleString()}</p>
                            <p className="text-xs text-slate-400">{d} day{d !== 1 ? 's' : ''}</p>
                        </div>
                    </div>

                    {/* Date row */}
                    <div className="flex items-center gap-3 mb-3 p-3 bg-slate-50 rounded-xl">
                        <div className="text-center">
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Pick Up</p>
                            <p className="text-sm font-bold text-slate-900">{fmt(booking.startDate)}</p>
                        </div>
                        <div className="flex-1 h-px bg-slate-200 relative">
                            <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-slate-50 px-1 text-slate-300 text-xs">→</span>
                        </div>
                        <div className="text-center">
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Drop Off</p>
                            <p className="text-sm font-bold text-slate-900">{fmt(booking.endDate)}</p>
                        </div>
                    </div>

                    {/* Renter contact + pickup location — shown once booking is confirmed */}
                    {['confirmed', 'approved', 'active', 'overdue', 'completed'].includes(booking.bookingStatus) && (
                        <div className="mb-3 p-3 bg-blue-50 border border-blue-100 rounded-xl space-y-2">
                            <p className="text-[10px] font-bold text-blue-400 uppercase tracking-widest">Owner & Pickup Details</p>
                            <div className="flex flex-wrap gap-x-5 gap-y-1.5">
                                {booking.renterId?.name && (
                                    <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                                        <span>👤</span> {booking.renterId.name}
                                    </div>
                                )}
                                {booking.renterId?.phone && (
                                    <a href={`tel:${booking.renterId.phone}`}
                                        className="flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:text-blue-800 transition-colors">
                                        <span>📞</span> {booking.renterId.phone}
                                    </a>
                                )}
                                {booking.renterId?.phone && (
                                    <a href={`https://wa.me/91${booking.renterId.phone.replace(/\D/g, '').slice(-10)}`}
                                        target="_blank" rel="noreferrer"
                                        className="flex items-center gap-1.5 text-xs font-bold text-emerald-600 hover:text-emerald-800 transition-colors">
                                        <span>💬</span> WhatsApp
                                    </a>
                                )}
                            </div>
                            {booking.vehicleId?.location && (
                                <div className="flex items-start gap-1.5 text-xs text-slate-600">
                                    <span className="mt-0.5">📍</span>
                                    <span className="flex-1">
                                        {[booking.vehicleId.location.address, booking.vehicleId.location.city, booking.vehicleId.location.state]
                                            .filter(Boolean).join(', ')}
                                    </span>
                                    {booking.vehicleId.location.coordinates?.length === 2 && (
                                        <a href={`https://www.google.com/maps/dir/?api=1&destination=${booking.vehicleId.location.coordinates[1]},${booking.vehicleId.location.coordinates[0]}`}
                                            target="_blank" rel="noreferrer"
                                            className="shrink-0 text-[10px] font-bold px-2 py-0.5 bg-white border border-blue-200 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors">
                                            🗺️ Navigate
                                        </a>
                                    )}
                                </div>
                            )}
                        </div>
                    )}

                    {/* ── ACTIVE: Step-by-step return guide ───────────────────── */}
                    {['active', 'overdue'].includes(booking.bookingStatus) && (
                        <div className="mb-3 p-3 bg-indigo-50 border border-indigo-200 rounded-xl">
                            <p className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest mb-2">How to return your vehicle</p>
                            <ol className="space-y-1.5">
                                {[
                                    `Drive safely and return by ${fmt(booking.endDate)}`,
                                    'Return to the pickup location shown above',
                                    'Tap Mark Ride as Finished so the owner knows the vehicle is back',
                                    'Owner inspects the vehicle and confirms completion — you can then write a review',
                                ].map((step, i) => (
                                    <li key={i} className="flex items-start gap-2 text-xs text-slate-600">
                                        <span className="shrink-0 w-5 h-5 bg-indigo-100 text-indigo-600 font-black text-[10px] rounded-full flex items-center justify-center">{i + 1}</span>
                                        {step}
                                    </li>
                                ))}
                            </ol>
                            {returnRequest?.status === 'pending' ? (
                                <div className="mt-3 p-2.5 bg-emerald-50 border border-emerald-200 rounded-lg">
                                    <p className="text-xs font-bold text-emerald-700">Return request sent</p>
                                    <p className="text-xs text-emerald-700 mt-0.5">Waiting for the owner to inspect and confirm.</p>
                                </div>
                            ) : (
                                <button
                                    onClick={handleReturnRequest}
                                    disabled={sendingReturnRequest}
                                    className="mt-3 w-full flex items-center justify-center gap-2 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white text-xs font-bold rounded-xl transition-all"
                                >
                                    {sendingReturnRequest ? 'Sending...' : '🏁 Mark Ride as Finished'}
                                </button>
                            )}
                            {booking.renterId?.phone && (
                                <a href={`https://wa.me/91${booking.renterId.phone.replace(/\D/g, '').slice(-10)}?text=${encodeURIComponent(`Hi, I am returning the ${booking.vehicleId?.vehicleName || 'vehicle'} (Booking #${String(booking._id).slice(-6).toUpperCase()}). Please confirm the handover.`)}`}
                                    target="_blank" rel="noreferrer"
                                    className="mt-3 flex items-center justify-center gap-2 py-2 bg-emerald-500 hover:bg-emerald-400 text-white text-xs font-bold rounded-xl transition-all">
                                    💬 WhatsApp: &ldquo;I&apos;m returning the vehicle&rdquo;
                                </a>
                            )}
                            {isLateReturn && (
                                <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2">
                                    <span className="text-red-500">⚠️</span>
                                    <p className="text-xs font-bold text-red-600">Return date was {fmt(booking.endDate)} — please return ASAP to minimise late charges.</p>
                                </div>
                            )}
                        </div>
                    )}

                    {/* ── COMPLETED: Late fine notice ──────────────────────────── */}
                    {booking.bookingStatus === 'completed' && booking.lateFineAmount > 0 && (
                        <div className="mb-3 p-3 bg-red-50 border border-red-200 rounded-xl flex items-start gap-2">
                            <span className="text-red-500 text-base">⚠️</span>
                            <div>
                                <p className="text-xs font-bold text-red-700">Late return fine applied</p>
                                <p className="text-xs text-red-600 mt-0.5">₹{(booking.lateFineAmount || 0).toLocaleString()} late charge · Final total: ₹{(booking.finalAmount || booking.totalAmount).toLocaleString()}</p>
                            </div>
                        </div>
                    )}

                    {/* Extension request status */}
                    {extension?.status && extension.status !== 'none' && (
                        <div className={`mb-3 p-3 rounded-xl border ${extension.status === 'pending'
                            ? 'bg-amber-50 border-amber-200'
                            : extension.status === 'approved'
                                ? 'bg-emerald-50 border-emerald-200'
                                : 'bg-red-50 border-red-200'}`}>
                            <p className={`text-xs font-bold ${extension.status === 'pending'
                                ? 'text-amber-700'
                                : extension.status === 'approved'
                                    ? 'text-emerald-700'
                                    : 'text-red-700'}`}>
                                {extension.status === 'pending' && 'Extension request pending owner approval'}
                                {extension.status === 'approved' && 'Extension approved'}
                                {extension.status === 'rejected' && 'Extension rejected'}
                            </p>
                            {extension.requestedEndDate && (
                                <p className="text-xs text-slate-600 mt-0.5">Requested return: {fmt(extension.requestedEndDate)}</p>
                            )}
                            {extension.status === 'approved' && extension.additionalAmount > 0 && (
                                <p className="text-xs text-slate-600 mt-0.5">Additional amount: ₹{extension.additionalAmount.toLocaleString()}</p>
                            )}
                            {extension.status === 'approved' && extension.additionalAmount > 0 && (
                                <p className="text-xs mt-0.5">
                                    <span className={`font-bold ${extension.paymentStatus === 'paid' ? 'text-emerald-700' : 'text-amber-700'}`}>
                                        Extension payment: {extension.paymentStatus === 'paid' ? 'Paid' : 'Pending'}
                                    </span>
                                </p>
                            )}
                            {extension.reviewerNote && (
                                <p className="text-xs text-slate-500 mt-1">Note: {extension.reviewerNote}</p>
                            )}
                        </div>
                    )}

                    {/* Payment status pill */}
                    <div className="flex items-center justify-between flex-wrap gap-2">
                        <div className="flex items-center gap-2">
                            <p className="text-xs text-slate-500">
                                📍 {booking.vehicleId?.location?.city || '—'}, {booking.vehicleId?.location?.state || '—'}
                            </p>
                            {/* Payment tag */}
                            {booking.paymentStatus === 'paid'
                                ? <span className="text-[10px] font-bold bg-green-100 text-green-700 px-2 py-0.5 rounded-full">✓ Paid</span>
                                : <span className="text-[10px] font-bold bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">⏳ Unpaid</span>}
                        </div>

                        <div className="flex items-center gap-2">
                            {/* Payment urgency countdown + Pay Now */}
                            {needsPayment && !['cancelled', 'rejected'].includes(booking.bookingStatus) && (
                                <div className="flex items-center gap-2">
                                    {booking.paymentDeadline && new Date(booking.paymentDeadline) > new Date() && (
                                        <PaymentCountdown
                                            paymentDeadline={booking.paymentDeadline}
                                            onExpired={() => {
                                                /* Booking will be auto-deleted by MongoDB TTL; just update UI */
                                            }}
                                        />
                                    )}
                                    <button onClick={() => onPay(booking)}
                                        className="text-xs font-bold px-3 py-1.5 rounded-lg bg-emerald-500 text-white hover:bg-emerald-400 transition-all shadow-sm shadow-emerald-200 flex items-center gap-1">
                                        💳 Pay Now
                                    </button>
                                </div>
                            )}

                            {/* Write Review button — for completed unreviewed bookings */}
                            {canReview && (
                                <button onClick={() => onReview(booking)}
                                    className="text-xs font-bold px-3 py-1.5 rounded-lg bg-yellow-400 hover:bg-yellow-300 text-slate-900 transition-all shadow-sm shadow-yellow-200">
                                    ⭐ Write Review
                                </button>
                            )}
                            {booking.bookingStatus === 'completed' && booking.hasReviewed && (
                                <span className="text-xs font-bold px-3 py-1.5 rounded-lg bg-slate-100 text-slate-400">✓ Reviewed</span>
                            )}

                            {/* Cancel */}
                            {canCancel && (
                                showConfirm ? (
                                    <div className="flex gap-2">
                                        <button onClick={() => setShowConfirm(false)}
                                            className="text-xs font-bold px-3 py-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50">
                                            Keep
                                        </button>
                                        <button onClick={handleCancel} disabled={cancelling}
                                            className="text-xs font-bold px-3 py-1.5 rounded-lg bg-red-500 text-white hover:bg-red-600 disabled:opacity-60">
                                            {cancelling ? '...' : 'Yes, Cancel'}
                                        </button>
                                    </div>
                                ) : (
                                    <button onClick={() => setShowConfirm(true)}
                                        className="text-xs font-bold px-3 py-1.5 rounded-lg border border-red-200 text-red-500 hover:bg-red-50 transition-all">
                                        Cancel
                                    </button>
                                )
                            )}

                            {canRequestExtension && (
                                <button onClick={handleRequestExtension} disabled={requestingExt}
                                    className="text-xs font-bold px-3 py-1.5 rounded-lg border border-indigo-200 text-indigo-600 hover:bg-indigo-50 transition-all disabled:opacity-60">
                                    {requestingExt ? 'Requesting...' : '📅 Request Extension'}
                                </button>
                            )}

                            {canPayExtension && (
                                <button onClick={handlePayExtension} disabled={payingExt}
                                    className="text-xs font-bold px-3 py-1.5 rounded-lg bg-indigo-500 text-white hover:bg-indigo-400 transition-all disabled:opacity-60">
                                    {payingExt ? 'Paying...' : `💳 Pay Extension ₹${(extension.additionalAmount || 0).toLocaleString()}`}
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </motion.div>
    );
};

/* ─── Page ─────────────────────────────────── */
const FILTERS = ['all', 'pending', 'approved', 'active', 'overdue', 'completed', 'cancelled'];

const MyBookingsPage = () => {
    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('all');
    const [payingBooking, setPayingBooking] = useState(null);
    const [reviewingBooking, setReviewingBooking] = useState(null);

    useEffect(() => {
        bookingAPI.getMyBookings()
            .then(res => setBookings(res.data.data?.bookings || res.data.data || []))
            .catch(() => toast.error('Failed to load bookings'))
            .finally(() => setLoading(false));
    }, []);

    const handleCancel = (id) => setBookings(b => b.map(x => x._id === id ? { ...x, bookingStatus: 'cancelled' } : x));
    const handlePayDone = () => setBookings(b => b.map(x => x._id === payingBooking._id ? { ...x, paymentStatus: 'paid', bookingStatus: 'approved' } : x));
    const handleReviewDone = () => setBookings(b => b.map(x => x._id === reviewingBooking._id ? { ...x, hasReviewed: true } : x));
    const handleExtensionUpdate = (updatedBooking) => {
        setBookings(b => b.map(x => x._id === updatedBooking._id ? updatedBooking : x));
    };

    const filtered = filter === 'all' ? bookings : bookings.filter(b => b.bookingStatus === filter);

    if (loading) return (
        <div className="flex items-center justify-center py-32">
            <div className="w-10 h-10 border-4 border-yellow-400 border-t-transparent rounded-full animate-spin" />
        </div>
    );

    return (
        <div>
            <div className="mb-6">
                <h1 className="text-2xl font-black text-slate-900">My Bookings</h1>
                <p className="text-sm text-slate-500 mt-0.5">{bookings.length} total booking{bookings.length !== 1 ? 's' : ''}</p>
            </div>

            {/* Filter tabs */}
            <div className="flex gap-2 mb-6 flex-wrap">
                {FILTERS.map(f => {
                    const count = f === 'all' ? bookings.length : bookings.filter(b => b.bookingStatus === f).length;
                    return (
                        <button key={f} onClick={() => setFilter(f)}
                            className={`px-3 py-1.5 rounded-full text-xs font-bold capitalize transition-all ${filter === f ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}>
                            {f} ({count})
                        </button>
                    );
                })}
            </div>

            {/* Empty */}
            {filtered.length === 0 ? (
                <div className="text-center py-24 bg-white rounded-2xl border border-dashed border-slate-200">
                    <div className="text-5xl mb-4">📋</div>
                    <h3 className="font-bold text-slate-700 text-xl mb-2">No bookings here</h3>
                    <p className="text-slate-400 text-sm">Start exploring vehicles to make your first booking!</p>
                </div>
            ) : (
                <AnimatePresence mode="popLayout">
                    <div className="space-y-4">
                        {filtered.map(b => (
                            <BookingCard
                                key={b._id}
                                booking={b}
                                onCancel={handleCancel}
                                onPay={setPayingBooking}
                                onReview={setReviewingBooking}
                                onExtensionUpdate={handleExtensionUpdate}
                            />
                        ))}
                    </div>
                </AnimatePresence>
            )}

            {/* Payment Modal */}
            {payingBooking && (
                <PaymentModal
                    booking={payingBooking}
                    onClose={() => setPayingBooking(null)}
                    onSuccess={() => {
                        handlePayDone();
                        setPayingBooking(null);
                        toast.success('🎉 Payment confirmed! Your booking is now active.');
                    }}
                />
            )}

            {/* Write Review Modal */}
            {reviewingBooking && (
                <WriteReviewModal
                    booking={reviewingBooking}
                    onClose={() => setReviewingBooking(null)}
                    onSuccess={() => {
                        handleReviewDone();
                        setReviewingBooking(null);
                    }}
                />
            )}
        </div>
    );
};

export default MyBookingsPage;
