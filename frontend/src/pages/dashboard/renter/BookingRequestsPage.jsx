import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { bookingAPI } from '../../../api/services';
import toast from 'react-hot-toast';

const STATUS_CONFIG = {
    pending: { label: 'Pending', bg: 'bg-amber-100 text-amber-700', dot: 'bg-amber-400' },
    approved: { label: 'Approved', bg: 'bg-emerald-100 text-emerald-700', dot: 'bg-emerald-500' },
    active: { label: 'In Progress', bg: 'bg-indigo-100 text-indigo-700', dot: 'bg-indigo-500' },
    overdue: { label: 'Overdue', bg: 'bg-red-100 text-red-700', dot: 'bg-red-500' },
    rejected: { label: 'Rejected', bg: 'bg-red-100 text-red-600', dot: 'bg-red-500' },
    cancelled: { label: 'Cancelled', bg: 'bg-slate-100 text-slate-500', dot: 'bg-slate-400' },
    completed: { label: 'Completed', bg: 'bg-blue-100 text-blue-700', dot: 'bg-blue-500' },
};

const formatDate = (d) =>
    d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

const daysBetween = (a, b) =>
    Math.max(1, Math.ceil((new Date(b) - new Date(a)) / (1000 * 60 * 60 * 24)));

const getErrorMessage = (err, fallback = 'Action failed') =>
    err?.response?.data?.message || err?.data?.message || err?.message || fallback;

/* ─── Single Booking Card ──────────────────────── */
const RequestCard = ({ booking, onStatusChange, onBookingUpdate }) => {
    const [loading, setLoading] = useState(null);

    // Backend returns bookingStatus (not status) and userId (not buyer), vehicleId (not vehicle)
    const status = booking.bookingStatus;
    const buyer = booking.userId;       // populated: { name, email, phone, profileImage }
    const vehicle = booking.vehicleId;   // populated: { vehicleName, brand, images }

    const s = STATUS_CONFIG[status] || STATUS_CONFIG.pending;
    const days = daysBetween(booking.startDate, booking.endDate);
    const isOverdue = status === 'overdue';
    const extension = booking.extensionRequest;
    const returnRequest = booking.returnRequest;
    const hasPendingExtensionTopUp = extension?.status === 'approved'
        && (extension?.additionalAmount || 0) > 0
        && extension?.paymentStatus !== 'paid';

    const updateStatus = async (newStatus) => {
        if (newStatus === 'completed' && hasPendingExtensionTopUp) {
            toast.error('Extension top-up is pending. Buyer must complete payment before closing booking.');
            return;
        }

        setLoading(newStatus);
        try {
            if (newStatus === 'completed') {
                // Separate endpoint: PATCH /bookings/:id/complete
                await bookingAPI.complete(booking._id, {});
            } else {
                // approve / reject: PATCH /bookings/:id/status
                await bookingAPI.updateStatus(booking._id, { status: newStatus });
            }
            toast.success(`Booking ${newStatus}! 🎉`);
            onStatusChange(booking._id, newStatus);
        } catch (err) {
            toast.error(getErrorMessage(err));
        } finally {
            setLoading(null);
        }
    };

    const respondExtension = async (action) => {
        setLoading(`ext_${action}`);
        try {
            const note = window.prompt(
                action === 'approve' ? 'Optional note for buyer' : 'Reason for rejection',
                action === 'approve' ? 'Approved. Please follow updated return date.' : 'Unable to extend due to other bookings.'
            ) || '';
            const res = await bookingAPI.respondExtension(booking._id, {
                action,
                reviewerNote: note,
            });

            toast.success(action === 'approve' ? 'Extension approved' : 'Extension rejected');
            onBookingUpdate(res.data.data.booking);
        } catch (err) {
            toast.error(getErrorMessage(err, 'Extension action failed'));
        } finally {
            setLoading(null);
        }
    };

    return (
        <motion.div layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 hover:shadow-md transition-all">

            {/* Header row */}
            <div className="flex items-start justify-between gap-4 flex-wrap">
                <div className="flex items-center gap-3 min-w-0">
                    {/* Vehicle thumbnail */}
                    <div className="w-14 h-14 rounded-xl bg-slate-100 overflow-hidden shrink-0">
                        {vehicle?.images?.[0]
                            ? <img src={vehicle.images[0]} alt="" className="w-full h-full object-cover" />
                            : <div className="w-full h-full flex items-center justify-center text-2xl">🚗</div>}
                    </div>
                    <div className="min-w-0">
                        {/* Vehicle name */}
                        <p className="font-bold text-slate-900 text-sm leading-tight truncate max-w-55">
                            {vehicle?.brand} {vehicle?.vehicleName || '—'}
                        </p>
                        {/* Buyer info */}
                        <p className="text-xs text-slate-500 mt-0.5">
                            👤 {buyer?.name || 'Unknown'} · 📞 {buyer?.phone || buyer?.email || '—'}
                        </p>
                    </div>
                </div>

                {/* Status badge */}
                <span className={`flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-full shrink-0 ${s.bg}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />
                    {s.label}
                </span>
            </div>

            {/* Dates + amount */}
            <div className="grid grid-cols-3 gap-3 mt-4 p-3 bg-slate-50 rounded-xl">
                <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Start</p>
                    <p className="text-xs font-bold text-slate-800 mt-0.5">{formatDate(booking.startDate)}</p>
                </div>
                <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">End</p>
                    <p className="text-xs font-bold text-slate-800 mt-0.5">{formatDate(booking.endDate)}</p>
                </div>
                <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">{days} Day{days !== 1 ? 's' : ''}</p>
                    <p className="text-xs font-black text-emerald-600 mt-0.5">₹{(booking.totalAmount || 0).toLocaleString()}</p>
                </div>
            </div>

            {/* Pickup location if present */}
            {booking.pickupLocation?.address && (
                <p className="text-xs text-slate-400 mt-2 truncate">📍 {booking.pickupLocation.address}</p>
            )}

            {extension?.status === 'pending' && (
                <div className="mt-3 p-3 bg-amber-50 border border-amber-200 rounded-xl space-y-2">
                    <p className="text-xs font-bold text-amber-800">Buyer requested extension</p>
                    {extension.requestedEndDate && (
                        <p className="text-xs text-amber-700">Requested new return: {formatDate(extension.requestedEndDate)}</p>
                    )}
                    {extension.reason && (
                        <p className="text-xs text-slate-600">Reason: {extension.reason}</p>
                    )}
                    <div className="flex gap-2">
                        <button onClick={() => respondExtension('approve')} disabled={loading === 'ext_approve'}
                            className="flex-1 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-white text-xs font-bold disabled:opacity-60">
                            {loading === 'ext_approve' ? 'Approving...' : '✅ Approve Extension'}
                        </button>
                        <button onClick={() => respondExtension('reject')} disabled={loading === 'ext_reject'}
                            className="flex-1 py-2 rounded-lg bg-red-100 hover:bg-red-200 text-red-700 text-xs font-bold disabled:opacity-60">
                            {loading === 'ext_reject' ? 'Rejecting...' : '❌ Reject'}
                        </button>
                    </div>
                </div>
            )}

            {extension?.status === 'approved' && (
                <div className="mt-3 p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl">
                    <p className="text-xs font-bold text-emerald-700">Extension approved</p>
                    {extension.requestedEndDate && (
                        <p className="text-xs text-emerald-700 mt-0.5">New return: {formatDate(extension.requestedEndDate)}</p>
                    )}
                    {(extension.additionalAmount || 0) > 0 && (
                        <p className={`text-xs mt-0.5 font-bold ${extension.paymentStatus === 'paid' ? 'text-emerald-700' : 'text-amber-700'}`}>
                            Extension top-up: {extension.paymentStatus === 'paid' ? 'Paid' : `Pending (₹${(extension.additionalAmount || 0).toLocaleString()})`}
                        </p>
                    )}
                </div>
            )}

            {isOverdue && (
                <div className="mt-3 p-2.5 bg-red-50 border border-red-200 rounded-xl">
                    <p className="text-xs font-bold text-red-700">Late return alert</p>
                    <p className="text-xs text-red-600 mt-0.5">Buyer has crossed end date. Contact buyer and complete after handover.</p>
                </div>
            )}

            {returnRequest?.status === 'pending' && (
                <div className="mt-3 p-3 bg-indigo-50 border border-indigo-200 rounded-xl space-y-2">
                    <p className="text-xs font-bold text-indigo-700">Buyer marked the ride as finished</p>
                    <p className="text-xs text-indigo-600">Inspect the vehicle, confirm handover, and then mark this booking as completed.</p>
                    {returnRequest.message && (
                        <p className="text-xs text-slate-600">Note: {returnRequest.message}</p>
                    )}
                </div>
            )}

            {hasPendingExtensionTopUp && (
                <div className="mt-3 p-2.5 bg-amber-50 border border-amber-200 rounded-xl">
                    <p className="text-xs font-bold text-amber-800">Cannot complete yet</p>
                    <p className="text-xs text-amber-700 mt-0.5">Buyer still needs to pay extension top-up before this booking can be closed.</p>
                </div>
            )}

            {/* Action buttons — shown based on bookingStatus */}
            {status === 'pending' && (
                <div className="flex gap-2 mt-4">
                    <button onClick={() => updateStatus('approved')} disabled={loading === 'approved'}
                        className="flex-1 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white font-bold text-xs transition-all disabled:opacity-60 shadow-sm shadow-emerald-200">
                        {loading === 'approved' ? 'Approving...' : '✅ Approve'}
                    </button>
                    <button onClick={() => updateStatus('rejected')} disabled={loading === 'rejected'}
                        className="flex-1 py-2.5 rounded-xl bg-red-100 hover:bg-red-200 text-red-600 font-bold text-xs transition-all disabled:opacity-60">
                        {loading === 'rejected' ? 'Rejecting...' : '❌ Reject'}
                    </button>
                </div>
            )}

            {status === 'approved' && (
                <div className="space-y-2 mt-4">
                    {/* Buyer contact strip */}
                    <div className="bg-blue-50 border border-blue-100 rounded-xl p-3 flex flex-wrap gap-x-4 gap-y-1.5">
                        <p className="text-[10px] font-bold text-blue-400 uppercase tracking-widest w-full">Buyer Contact</p>
                        {buyer?.phone && (
                            <a href={`tel:${buyer.phone}`} className="text-xs font-bold text-blue-600 flex items-center gap-1">
                                📞 {buyer.phone}
                            </a>
                        )}
                        {buyer?.phone && (
                            <a href={`https://wa.me/91${buyer.phone.replace(/\D/g, '').slice(-10)}`}
                                target="_blank" rel="noreferrer"
                                className="text-xs font-bold text-emerald-600 flex items-center gap-1">
                                💬 WhatsApp
                            </a>
                        )}
                        {buyer?.email && (
                            <a href={`mailto:${buyer.email}`} className="text-xs text-slate-500 flex items-center gap-1">
                                ✉️ {buyer.email}
                            </a>
                        )}
                    </div>
                    <div className="flex gap-2">
                        <button onClick={() => updateStatus('active')} disabled={loading === 'active'}
                            className="flex-1 py-2.5 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white font-bold text-xs transition-all disabled:opacity-60">
                            {loading === 'active' ? 'Starting...' : '🚗 Start Rental (Handed Over)'}
                        </button>
                        <button
                            onClick={() => updateStatus('completed')}
                            disabled={loading === 'completed' || returnRequest?.status !== 'pending' || hasPendingExtensionTopUp}
                            className="py-2.5 px-3 rounded-xl bg-blue-100 hover:bg-blue-200 text-blue-700 font-bold text-xs transition-all disabled:opacity-60"
                        >
                            🏁 {hasPendingExtensionTopUp ? 'Waiting for extension payment' : (returnRequest?.status === 'pending' ? 'Complete' : 'Waiting for buyer return request')}
                        </button>
                    </div>
                </div>
            )}

            {status === 'active' && (
                <div className="space-y-2 mt-4">
                    <button onClick={() => updateStatus('completed')} disabled={loading === 'completed' || returnRequest?.status !== 'pending' || hasPendingExtensionTopUp}
                        className="w-full py-2.5 rounded-xl bg-blue-500 hover:bg-blue-400 text-white font-bold text-xs transition-all disabled:opacity-60">
                        {loading === 'completed'
                            ? 'Completing...'
                            : hasPendingExtensionTopUp
                                ? '🏁 Waiting for Extension Payment'
                                : returnRequest?.status === 'pending'
                                ? '🏁 Mark as Returned & Completed'
                                : '🏁 Waiting for Buyer Return Request'}
                    </button>
                    {returnRequest?.status === 'pending' && (
                        <p className="text-[11px] text-slate-500 text-center">Buyer has already marked the ride as finished. You can now close the booking.</p>
                    )}
                </div>
            )}

            {status === 'overdue' && (
                <div className="space-y-2 mt-4">
                    <button onClick={() => updateStatus('completed')} disabled={loading === 'completed' || returnRequest?.status !== 'pending' || hasPendingExtensionTopUp}
                        className="w-full py-2.5 rounded-xl bg-red-500 hover:bg-red-400 text-white font-bold text-xs transition-all disabled:opacity-60">
                        {loading === 'completed'
                            ? 'Completing...'
                            : hasPendingExtensionTopUp
                                ? '🏁 Waiting for Extension Payment'
                                : returnRequest?.status === 'pending'
                                ? '🏁 Mark as Returned & Completed (Overdue)'
                                : '🏁 Waiting for Buyer Return Request'}
                    </button>
                    {returnRequest?.status === 'pending' && (
                        <p className="text-[11px] text-red-600 text-center">Buyer has already confirmed the return. Please verify and close the booking.</p>
                    )}
                </div>
            )}
        </motion.div>
    );
};

/* ─── Main Page ────────────────────────────────── */
const FILTERS = ['all', 'pending', 'approved', 'active', 'overdue', 'completed', 'rejected', 'cancelled'];

const BookingRequestsPage = () => {
    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('all');

    useEffect(() => {
        bookingAPI.getRenterBookings()
            .then(res => {
                // Backend returns the array directly as data
                const data = res.data.data;
                setBookings(Array.isArray(data) ? data : data?.bookings || []);
            })
            .catch(() => toast.error('Failed to load booking requests'))
            .finally(() => setLoading(false));
    }, []);

    // Update local state when renter approves/rejects
    const handleStatusChange = (id, newStatus) => {
        setBookings(b => b.map(x => x._id === id ? { ...x, bookingStatus: newStatus } : x));
    };

    const handleBookingUpdate = (updatedBooking) => {
        setBookings(b => b.map(x => x._id === updatedBooking._id ? updatedBooking : x));
    };

    // Filter uses bookingStatus
    const filtered = filter === 'all' ? bookings : bookings.filter(b => b.bookingStatus === filter);
    const pendingCount = bookings.filter(b => b.bookingStatus === 'pending').length;

    if (loading) return (
        <div className="flex items-center justify-center py-32">
            <div className="w-10 h-10 border-4 border-yellow-400 border-t-transparent rounded-full animate-spin" />
        </div>
    );

    return (
        <div>
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h1 className="text-2xl font-black text-slate-900">Booking Requests</h1>
                    <p className="text-sm text-slate-500 mt-0.5">
                        {bookings.length} total ·{' '}
                        {pendingCount > 0
                            ? <span className="text-amber-600 font-bold">{pendingCount} pending action</span>
                            : 'All caught up!'}
                    </p>
                </div>
            </div>

            {/* Filter tabs */}
            <div className="flex gap-2 mb-6 flex-wrap">
                {FILTERS.map(f => {
                    const count = f === 'all'
                        ? bookings.length
                        : bookings.filter(b => b.bookingStatus === f).length;
                    return (
                        <button key={f} onClick={() => setFilter(f)}
                            className={`px-3 py-1.5 rounded-full text-xs font-bold capitalize transition-all ${filter === f
                                ? 'bg-slate-900 text-white'
                                : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}>
                            {f} ({count})
                        </button>
                    );
                })}
            </div>

            {/* Empty state */}
            {filtered.length === 0 && (
                <div className="text-center py-24 bg-white rounded-2xl border border-dashed border-slate-200">
                    <div className="text-5xl mb-3">📭</div>
                    <h3 className="font-bold text-slate-800 text-lg">No {filter !== 'all' ? filter : ''} requests</h3>
                    <p className="text-slate-500 text-sm mt-1">Booking requests from buyers will appear here.</p>
                </div>
            )}

            {/* Cards grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {filtered.map(b => (
                    <RequestCard
                        key={b._id}
                        booking={b}
                        onStatusChange={handleStatusChange}
                        onBookingUpdate={handleBookingUpdate}
                    />
                ))}
            </div>
        </div>
    );
};

export default BookingRequestsPage;
