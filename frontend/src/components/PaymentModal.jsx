import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { paymentAPI, bookingAPI } from '../api/services';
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

/**
 * Formats seconds → "MM:SS"
 */
const fmtCountdown = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

/**
 * PaymentModal
 * Props:
 *   booking      – the booking object (needs _id, totalAmount, vehicleId, paymentDeadline)
 *   onClose()    – called on dismiss / expiry
 *   onSuccess()  – called after payment verified
 */
const PaymentModal = ({ booking, onClose, onSuccess }) => {
    const [loading, setLoading] = useState(false);

    // ── countdown ──────────────────────────────────────────────────────────
    const getInitialSecs = () => {
        if (!booking?.paymentDeadline) return 600; // fallback 10 min
        const diff = Math.max(0, Math.floor((new Date(booking.paymentDeadline) - Date.now()) / 1000));
        return diff;
    };
    const [timeLeft, setTimeLeft] = useState(getInitialSecs);
    const expiredRef = useRef(false);

    useEffect(() => {
        if (timeLeft <= 0) return;
        const id = setInterval(() => {
            setTimeLeft(prev => {
                if (prev <= 1) {
                    clearInterval(id);
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);
        return () => clearInterval(id);
    }, []); // run once on mount

    // Auto-cancel when timer hits 0
    useEffect(() => {
        if (timeLeft === 0 && !expiredRef.current) {
            expiredRef.current = true;
            toast.error('⏰ Payment time expired. Your slot has been released.', { duration: 5000 });
            // Silently cancel the pending booking so the slot is freed for others
            bookingAPI.cancel(booking._id, { reason: 'Payment timeout — booking auto-cancelled' })
                .catch(() => { /* best effort */ });
            onClose?.();
        }
    }, [timeLeft]); // eslint-disable-line

    const isUrgent = timeLeft <= 120; // last 2 minutes
    const isExpired = timeLeft === 0;
    // ───────────────────────────────────────────────────────────────────────

    const handlePay = async () => {
        if (isExpired) return;
        setLoading(true);
        try {
            // 1. Load Razorpay SDK
            const ok = await loadRazorpay();
            if (!ok) {
                toast.error('Razorpay SDK failed to load. Check your internet connection.');
                setLoading(false);
                return;
            }

            // 2. Create order on backend
            const { data } = await paymentAPI.createOrder({ bookingId: booking._id });
            const { orderId, amount, currency, keyId, prefill } = data.data;

            // 3. Open Razorpay checkout
            const options = {
                key: keyId,
                amount,
                currency,
                name: 'Pick n Drop',
                description: `Booking: ${booking.vehicleId?.vehicleName || 'Vehicle Rental'}`,
                order_id: orderId,
                prefill: {
                    name: prefill?.name || '',
                    email: prefill?.email || '',
                    contact: prefill?.contact || '',
                },
                theme: { color: '#22c55e' },
                modal: {
                    ondismiss: () => {
                        toast('Payment cancelled', { icon: '️🚪' });
                        setLoading(false);
                    },
                },
                handler: async (response) => {
                    // 4. Verify payment on backend
                    try {
                        await paymentAPI.verifyPayment({
                            razorpay_order_id: response.razorpay_order_id,
                            razorpay_payment_id: response.razorpay_payment_id,
                            razorpay_signature: response.razorpay_signature,
                        });
                        toast.success('🎉 Payment successful! Booking confirmed.');
                        onSuccess?.();
                    } catch (err) {
                        toast.error(err?.response?.data?.message || 'Payment verification failed');
                    } finally {
                        setLoading(false);
                    }
                },
            };

            const rzp = new window.Razorpay(options);
            rzp.open();
        } catch (err) {
            toast.error(err?.response?.data?.message || 'Failed to initiate payment');
            setLoading(false);
        }
    };

    const fmt = (d) => d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
    const days = booking?.startDate && booking?.endDate
        ? Math.max(1, Math.ceil((new Date(booking.endDate) - new Date(booking.startDate)) / 86400000))
        : 1;

    return (
        <AnimatePresence>
            <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4">
                {/* Backdrop */}
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                    className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />

                {/* Sheet */}
                <motion.div initial={{ opacity: 0, y: 48, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 48, scale: 0.97 }} transition={{ type: 'spring', stiffness: 280, damping: 28 }}
                    className="relative z-10 w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden">

                    {/* Green header */}
                    <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 px-6 pt-8 pb-10 text-white">
                        <button onClick={onClose} className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/20 flex items-center justify-center hover:bg-white/30 transition-all">
                            <svg width="14" height="14" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="3">
                                <path d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                        <p className="text-emerald-100 text-sm font-bold uppercase tracking-widest mb-1">Secure Checkout</p>
                        <h2 className="text-2xl font-black mb-1">{booking.vehicleId?.brand} {booking.vehicleId?.vehicleName}</h2>
                        <p className="text-emerald-100 text-sm">{fmt(booking.startDate)} → {fmt(booking.endDate)} · {days} day{days !== 1 ? 's' : ''}</p>

                        {/* ── Countdown badge ─────────────────────────────── */}
                        <div className={`mt-3 inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-black
                            ${isUrgent ? 'bg-red-500/90 text-white animate-pulse' : 'bg-white/20 text-white'}`}>
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                                <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
                            </svg>
                            {isExpired ? 'Slot expired' : `Slot reserved for ${fmtCountdown(timeLeft)}`}
                        </div>
                        {isUrgent && !isExpired && (
                            <p className="text-red-200 text-xs mt-1.5 font-bold">⚠ Complete payment before your slot expires!</p>
                        )}
                    </div>

                    {/* Price card overlap */}
                    <div className="-mt-6 mx-4">
                        <div className="bg-white rounded-2xl shadow-lg p-4 flex items-center justify-between border border-slate-100">
                            <div>
                                <p className="text-xs font-bold text-slate-400 uppercase tracking-wide">Total Amount</p>
                                <p className="text-3xl font-black text-slate-900">₹{(booking.totalAmount || 0).toLocaleString()}</p>
                            </div>
                            <div className="text-right">
                                <p className="text-xs font-bold text-slate-400 uppercase tracking-wide">Incl. Platform fee</p>
                                <p className="text-sm font-bold text-emerald-600">₹{(booking.platformFee || Math.round((booking.totalAmount || 0) * 0.1)).toLocaleString()}</p>
                            </div>
                        </div>
                    </div>

                    {/* Body */}
                    <div className="p-6 space-y-4">
                        {/* Trust badges */}
                        <div className="grid grid-cols-3 gap-3">
                            {[
                                { icon: '🔒', label: 'SSL Secured' },
                                { icon: '⚡', label: 'Instant Confirm' },
                                { icon: '↩️', label: 'Free Cancel' },
                            ].map(({ icon, label }) => (
                                <div key={label} className="flex flex-col items-center gap-1 p-3 bg-slate-50 rounded-xl border border-slate-100">
                                    <span className="text-xl">{icon}</span>
                                    <span className="text-[10px] font-bold text-slate-500 text-center">{label}</span>
                                </div>
                            ))}
                        </div>

                        {/* Payment methods */}
                        <div className="flex items-center gap-2 justify-center">
                            <span className="text-xs text-slate-400 font-medium">Powered by</span>
                            <span className="font-black text-slate-700 text-sm">Razorpay</span>
                            <span className="text-slate-200">·</span>
                            <span className="text-xs text-slate-400">UPI · Cards · NetBanking · Wallets</span>
                        </div>

                        {/* Pay button */}
                        <button onClick={handlePay} disabled={loading || isExpired}
                            className="w-full py-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 active:bg-emerald-600 text-white font-black text-base transition-all shadow-lg shadow-emerald-500/30 disabled:opacity-60 flex items-center justify-center gap-2">
                            {isExpired ? (
                                <>⏰ Slot expired — please rebook</>
                            ) : loading ? (
                                <>
                                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                    Processing…
                                </>
                            ) : (
                                <>🔐 Pay ₹{(booking.totalAmount || 0).toLocaleString()}</>
                            )}
                        </button>

                        <p className="text-center text-xs text-slate-400">
                            By paying you agree to our <span className="text-emerald-600 font-bold">Terms of Service</span>
                        </p>
                    </div>
                </motion.div>
            </div>
        </AnimatePresence>
    );
};

export default PaymentModal;

