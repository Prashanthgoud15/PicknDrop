import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { reviewAPI } from '../api/services';
import toast from 'react-hot-toast';

/* ─── Star Picker ──────────────────────────── */
const StarPicker = ({ value, onChange }) => (
    <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" onClick={() => onChange(n)}
                className={`text-3xl transition-transform hover:scale-110 ${n <= value ? 'text-yellow-400' : 'text-slate-200'}`}>
                ★
            </button>
        ))}
    </div>
);

const LABELS = ['', 'Poor', 'Fair', 'Good', 'Very Good', 'Excellent'];

/**
 * WriteReviewModal
 * Props:
 *   booking   – completed booking object (needs _id, vehicleId._id, vehicleId.vehicleName, vehicleId.images)
 *   onClose() – dismiss
 *   onSuccess(review) – after review posted
 */
const WriteReviewModal = ({ booking, onClose, onSuccess }) => {
    const [rating, setRating] = useState(5);
    const [comment, setComment] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!comment.trim()) return toast.error('Please write a comment');
        setLoading(true);
        try {
            const formData = new FormData();
            formData.append('vehicleId', booking.vehicleId?._id || booking.vehicleId);
            formData.append('bookingId', booking._id);
            formData.append('rating', rating);
            formData.append('comment', comment.trim());

            const { data } = await reviewAPI.create(formData);
            toast.success('🌟 Review submitted! Thank you.');
            onSuccess?.(data.data?.review);
        } catch (err) {
            toast.error(err?.response?.data?.message || 'Failed to submit review');
        } finally {
            setLoading(false);
        }
    };

    const vehicleName = booking.vehicleId?.vehicleName || booking.vehicleId?.brand || 'Vehicle';

    return (
        <AnimatePresence>
            <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4">
                {/* Backdrop */}
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                    className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />

                {/* Sheet */}
                <motion.div initial={{ opacity: 0, y: 40, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 40 }} transition={{ type: 'spring', stiffness: 300, damping: 28 }}
                    className="relative z-10 w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden">

                    {/* Header */}
                    <div className="bg-gradient-to-br from-yellow-400 to-yellow-500 px-6 pt-6 pb-8">
                        <button onClick={onClose}
                            className="absolute top-4 right-4 w-8 h-8 rounded-full bg-black/10 flex items-center justify-center hover:bg-black/20 transition-all">
                            <svg width="14" height="14" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="3">
                                <path d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                        <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-xl bg-white/20 overflow-hidden flex-shrink-0">
                                {booking.vehicleId?.images?.[0]
                                    ? <img src={booking.vehicleId.images[0]} alt="" className="w-full h-full object-cover" />
                                    : <div className="w-full h-full flex items-center justify-center text-xl">🚗</div>}
                            </div>
                            <div>
                                <p className="text-yellow-900/60 text-xs font-bold uppercase tracking-wide">Write a Review</p>
                                <h2 className="font-black text-slate-900 text-lg leading-tight">{vehicleName}</h2>
                            </div>
                        </div>
                    </div>

                    {/* Form */}
                    <form onSubmit={handleSubmit} className="p-6 space-y-5">
                        {/* Stars */}
                        <div>
                            <p className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-2">Your Rating</p>
                            <StarPicker value={rating} onChange={setRating} />
                            <p className="text-sm font-bold text-yellow-500 mt-1">{LABELS[rating]}</p>
                        </div>

                        {/* Comment */}
                        <div>
                            <p className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-2">Your Review</p>
                            <textarea
                                value={comment}
                                onChange={(e) => setComment(e.target.value)}
                                placeholder="Share your experience with this vehicle and owner…"
                                maxLength={500}
                                rows={4}
                                className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-yellow-400 resize-none transition-all"
                            />
                            <p className="text-right text-xs text-slate-400 mt-1">{comment.length}/500</p>
                        </div>

                        {/* Submit */}
                        <button type="submit" disabled={loading || !comment.trim()}
                            className="w-full py-3.5 rounded-2xl bg-yellow-400 hover:bg-yellow-300 text-slate-900 font-black text-sm transition-all shadow-lg shadow-yellow-400/30 disabled:opacity-50 flex items-center justify-center gap-2">
                            {loading
                                ? <><div className="w-4 h-4 border-2 border-slate-700 border-t-transparent rounded-full animate-spin" /> Submitting…</>
                                : '⭐ Submit Review'}
                        </button>
                    </form>
                </motion.div>
            </div>
        </AnimatePresence>
    );
};

export default WriteReviewModal;
