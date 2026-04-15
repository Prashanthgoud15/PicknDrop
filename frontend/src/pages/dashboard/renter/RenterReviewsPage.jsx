import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { vehicleAPI, reviewAPI } from '../../../api/services';
import toast from 'react-hot-toast';

/* ─── Star Display ─────────────────────────── */
const Stars = ({ rating }) => (
    <span className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map(s => (
            <span key={s} className={`text-sm ${s <= Math.round(rating) ? 'text-yellow-400' : 'text-slate-200'}`}>★</span>
        ))}
    </span>
);

/* ─── Reply Form ───────────────────────────── */
const ReplyForm = ({ reviewId, existing, onReplied }) => {
    const [open, setOpen] = useState(false);
    const [text, setText] = useState(existing || '');
    const [loading, setLoading] = useState(false);

    const submit = async (e) => {
        e.preventDefault();
        if (!text.trim()) return toast.error('Reply cannot be empty');
        setLoading(true);
        try {
            await reviewAPI.reply(reviewId, { comment: text.trim() });
            toast.success('Reply posted!');
            onReplied(reviewId, text.trim());
            setOpen(false);
        } catch (err) {
            toast.error(err?.response?.data?.message || 'Failed to reply');
        } finally {
            setLoading(false);
        }
    };

    if (existing && !open) {
        return (
            <div className="mt-3 pl-3 border-l-2 border-yellow-400 bg-yellow-50 rounded-r-xl p-3">
                <p className="text-xs font-bold text-yellow-700 mb-1">🚗 Your reply</p>
                <p className="text-xs text-slate-600">{existing}</p>
                <button onClick={() => setOpen(true)} className="mt-1.5 text-xs font-bold text-yellow-600 hover:underline">
                    Edit reply
                </button>
            </div>
        );
    }

    return (
        <div className="mt-3">
            {!open ? (
                <button onClick={() => setOpen(true)}
                    className="text-xs font-bold px-3 py-1.5 rounded-lg border border-yellow-300 text-yellow-700 hover:bg-yellow-50 transition-all">
                    💬 Reply to review
                </button>
            ) : (
                <AnimatePresence>
                    <motion.form initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                        onSubmit={submit} className="space-y-2">
                        <textarea
                            value={text}
                            onChange={e => setText(e.target.value)}
                            placeholder="Write a professional reply to this customer review…"
                            rows={3}
                            maxLength={300}
                            className="w-full border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-yellow-400 resize-none"
                        />
                        <div className="flex gap-2">
                            <button type="submit" disabled={loading || !text.trim()}
                                className="text-xs font-bold px-3 py-1.5 rounded-lg bg-yellow-400 hover:bg-yellow-300 text-slate-900 disabled:opacity-50 transition-all">
                                {loading ? '...' : 'Post Reply'}
                            </button>
                            <button type="button" onClick={() => { setOpen(false); setText(existing || ''); }}
                                className="text-xs font-bold px-3 py-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 transition-all">
                                Cancel
                            </button>
                        </div>
                    </motion.form>
                </AnimatePresence>
            )}
        </div>
    );
};

/* ─── Page ─────────────────────────────────── */
const RenterReviewsPage = () => {
    const [vehicles, setVehicles] = useState([]);
    const [reviews, setReviews] = useState([]);   // flat list with vehicleName attached
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('all');

    useEffect(() => {
        const loadReviews = async () => {
            try {
                const v = await vehicleAPI.getMyVehicles();
                const myVehicles = v.data.data?.vehicles || v.data.data || [];
                setVehicles(myVehicles);

                const all = await Promise.all(
                    myVehicles.map(veh =>
                        reviewAPI.getVehicleReviews(veh._id)
                            .then(r => (r.data.data || []).map(rev => ({
                                ...rev,
                                _vehicleName: `${veh.brand} ${veh.vehicleName}`,
                                _vehicleId: veh._id,
                            })))
                            .catch(() => [])
                    )
                );
                setReviews(all.flat().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
            } catch {
                toast.error('Failed to load reviews');
            } finally {
                setLoading(false);
            }
        };
        loadReviews();
    }, []);

    const handleReplied = (reviewId, text) => {
        setReviews(prev => prev.map(r =>
            r._id === reviewId
                ? { ...r, ownerReply: { comment: text, repliedAt: new Date() } }
                : r
        ));
    };

    const uniqueVehicleIds = [...new Set(reviews.map(r => r._vehicleId))];
    const vehicleOptions = [{ id: 'all', name: 'All Vehicles' }, ...uniqueVehicleIds.map(id => ({
        id, name: reviews.find(r => r._vehicleId === id)?._vehicleName || id,
    }))];

    const filtered = filter === 'all' ? reviews : reviews.filter(r => r._vehicleId === filter);

    const avgRating = reviews.length ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1) : '—';
    const replied = reviews.filter(r => r.ownerReply?.comment).length;

    if (loading) return (
        <div className="flex items-center justify-center py-32">
            <div className="w-10 h-10 border-4 border-yellow-400 border-t-transparent rounded-full animate-spin" />
        </div>
    );

    return (
        <div>
            {/* Header */}
            <div className="mb-6">
                <h1 className="text-2xl font-black text-slate-900">Customer Reviews</h1>
                <p className="text-sm text-slate-500 mt-0.5">Manage and reply to reviews on your vehicles</p>
            </div>

            {/* Stats row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
                {[
                    { label: 'Total Reviews', value: reviews.length },
                    { label: 'Avg Rating', value: `★ ${avgRating}` },
                    { label: 'Replied', value: replied },
                    { label: 'Pending Reply', value: reviews.length - replied },
                ].map(({ label, value }) => (
                    <div key={label} className="bg-white rounded-xl border border-slate-100 p-4 text-center shadow-sm">
                        <p className="text-2xl font-black text-slate-900">{value}</p>
                        <p className="text-xs font-bold text-slate-400 mt-1">{label}</p>
                    </div>
                ))}
            </div>

            {/* Vehicle filter */}
            {vehicleOptions.length > 2 && (
                <div className="flex gap-2 mb-5 flex-wrap">
                    {vehicleOptions.map(({ id, name }) => (
                        <button key={id} onClick={() => setFilter(id)}
                            className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all ${filter === id ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}>
                            {name}
                        </button>
                    ))}
                </div>
            )}

            {/* Reviews list */}
            {filtered.length === 0 ? (
                <div className="text-center py-24 bg-white rounded-2xl border border-dashed border-slate-200">
                    <div className="text-5xl mb-3">⭐</div>
                    <h3 className="font-bold text-slate-700 text-lg mb-1">No reviews yet</h3>
                    <p className="text-slate-400 text-sm">Reviews will appear here after completed bookings.</p>
                </div>
            ) : (
                <div className="space-y-4">
                    {filtered.map(r => (
                        <motion.div key={r._id} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                            className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
                            {/* Vehicle tag */}
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-3">
                                🚗 {r._vehicleName}
                            </p>

                            <div className="flex items-start gap-3">
                                {/* Avatar */}
                                <div className="w-10 h-10 rounded-full bg-slate-100 overflow-hidden flex-shrink-0">
                                    {r.userId?.profileImage
                                        ? <img src={r.userId.profileImage} alt="" className="w-full h-full object-cover" />
                                        : <div className="w-full h-full flex items-center justify-center text-sm font-black text-slate-500">
                                            {r.userId?.name?.[0]?.toUpperCase() || '?'}
                                        </div>}
                                </div>

                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <p className="font-bold text-slate-900 text-sm">{r.userId?.name || 'Anonymous'}</p>
                                        <Stars rating={r.rating} />
                                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${r.rating >= 4 ? 'bg-green-100 text-green-700' :
                                                r.rating >= 3 ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-600'
                                            }`}>
                                            {r.rating >= 4 ? 'Positive' : r.rating >= 3 ? 'Neutral' : 'Negative'}
                                        </span>
                                        <span className="text-xs text-slate-400 ml-auto">
                                            {new Date(r.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                                        </span>
                                    </div>
                                    <p className="text-sm text-slate-600 mt-1 leading-relaxed">{r.comment}</p>

                                    {/* Review images */}
                                    {r.images?.length > 0 && (
                                        <div className="flex gap-2 mt-2 flex-wrap">
                                            {r.images.map((img, i) => (
                                                <img key={i} src={img} alt="" className="w-14 h-14 rounded-lg object-cover border border-slate-100" />
                                            ))}
                                        </div>
                                    )}

                                    {/* Reply section */}
                                    <ReplyForm
                                        reviewId={r._id}
                                        existing={r.ownerReply?.comment}
                                        onReplied={handleReplied}
                                    />
                                </div>
                            </div>
                        </motion.div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default RenterReviewsPage;
