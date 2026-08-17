import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../../context/AuthContext';
import { bookingAPI, vehicleAPI } from '../../api/services';
import { SkeletonCard } from '../../components/Loader';
import toast from 'react-hot-toast';

const StatCard = ({ icon, label, value, color, link, delay = 0 }) => (
    <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay }}
        className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm hover:border-emerald-100 transition-all"
    >
        <div className="flex items-start justify-between mb-4">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-xl ${color}`}>
                {icon}
            </div>
            {link && (
                <Link to={link} className="w-8 h-8 rounded-full bg-slate-50 flex items-center justify-center text-slate-400 hover:bg-emerald-50 hover:text-emerald-500 transition-colors">
                    <svg width="14" height="14" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="3">
                        <path d="M5 12h14M12 5l7 7-7 7" />
                    </svg>
                </Link>
            )}
        </div>
        <div>
            <p className="text-2xl font-bold text-slate-900 tracking-tight leading-none mb-1.5">{value}</p>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest leading-none">{label}</p>
        </div>
    </motion.div>
);

const BuyerDashboard = () => {
    const { user } = useAuth();
    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        bookingAPI.getMyBookings({ limit: 5 })
            .then((res) => setBookings(res.data.data || []))
            .catch(() => { })
            .finally(() => setLoading(false));
    }, []);

    const handleShare = async () => {
        const shareData = {
            title: 'PickNDrop',
            text: 'Check out PickNDrop, a peer-to-peer vehicle rental platform.',
            url: window.location.origin,
        };

        if (navigator.share) {
            try {
                await navigator.share(shareData);
            } catch (err) {
                // User cancelled or share failed, ignore
            }
        } else {
            try {
                await navigator.clipboard.writeText(window.location.origin);
                toast.success('Link copied! Share PickNDrop with your friends.');
            } catch (err) {
                toast.error('Failed to copy link.');
            }
        }
    };

    const pending = bookings.filter(b => b.bookingStatus === 'pending').length;
    const active = bookings.filter(b => b.bookingStatus === 'approved').length;
    const completed = bookings.filter(b => b.bookingStatus === 'completed').length;

    const statusColor = {
        pending: 'bg-amber-100 text-amber-700',
        approved: 'bg-emerald-100 text-emerald-700',
        rejected: 'bg-red-100 text-red-700',
        cancelled: 'bg-slate-100 text-slate-700',
        completed: 'bg-blue-100 text-blue-700',
    };

    return (
        <div className="space-y-8 pb-12">
            {/* Header section */}
            <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl md:text-3xl font-bold text-slate-900 tracking-tight">
                        Welcome back, {user?.name?.split(' ')[0]} <span className="inline-block">👋</span>
                    </h1>
                    <p className="text-slate-500 text-sm md:text-base font-medium">Manage your rentals and find your next ride.</p>
                </div>
                <div className="flex items-center gap-3">
                    <Link to="/vehicles" className="bg-emerald-500 hover:bg-emerald-600 text-white px-6 py-2.5 rounded-xl font-bold text-sm shadow-lg shadow-emerald-500/20 transition-all">
                        Find a Vehicle
                    </Link>
                </div>
            </header>

            {/* Quick Stats Grid */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
                <StatCard icon="📅" label="Total Bookings" value={bookings.length} color="bg-blue-50 text-blue-600" link="/buyer/bookings" delay={0.1} />
                <StatCard icon="⌛" label="Pending Approval" value={pending} color="bg-amber-50 text-amber-600" link="/buyer/bookings?status=pending" delay={0.2} />
                <StatCard icon="🚗" label="Active Rentals" value={active} color="bg-emerald-50 text-emerald-600" link="/buyer/bookings?status=approved" delay={0.3} />
                <StatCard icon="✅" label="Completed" value={completed} color="bg-slate-50 text-slate-600" link="/buyer/bookings?status=completed" delay={0.4} />
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
                {/* Recent Activity Table */}
                <div className="xl:col-span-2 space-y-6">
                    <div className="bg-white rounded-2xl p-6 md:p-8 border border-slate-100 shadow-sm">
                        <div className="flex items-center justify-between mb-8">
                            <h2 className="text-xl font-bold text-slate-900 tracking-tight">Recent Bookings</h2>
                            <Link to="/buyer/bookings" className="text-xs font-bold uppercase tracking-widest text-emerald-600 hover:text-emerald-700 transition-colors">View All</Link>
                        </div>

                        {loading ? (
                            <div className="space-y-4">
                                {[1, 2, 3].map(i => <div key={i} className="h-20 bg-slate-50 rounded-xl animate-pulse" />)}
                            </div>
                        ) : bookings.length === 0 ? (
                            <div className="text-center py-16 bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200">
                                <div className="w-16 h-16 rounded-full bg-white flex items-center justify-center text-3xl mx-auto mb-4 shadow-sm">🚗</div>
                                <h3 className="text-lg font-bold text-slate-900">No bookings yet</h3>
                                <p className="text-slate-500 text-sm mb-8 max-w-[240px] mx-auto leading-relaxed">Your upcoming journeys will appear here once you book a ride.</p>
                                <Link to="/vehicles" className="bg-emerald-500 hover:bg-emerald-600 text-white px-8 py-2.5 rounded-xl font-bold text-sm shadow-lg shadow-emerald-500/20 transition-all">Browse Vehicles</Link>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {bookings.slice(0, 5).map((booking) => (
                                    <div key={booking._id} className="group flex items-center gap-4 p-4 rounded-xl bg-white border border-slate-50 hover:border-emerald-100 hover:bg-emerald-50/20 transition-all duration-300">
                                        <div className="w-14 h-14 md:w-16 md:h-16 rounded-xl overflow-hidden shrink-0 shadow-sm group-hover:scale-105 transition-transform">
                                            <img
                                                src={booking.vehicleId?.images?.[0] || '/placeholder-vehicle.jpg'}
                                                alt=""
                                                className="w-full h-full object-cover"
                                            />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="font-bold text-slate-900 truncate mb-1">{booking.vehicleId?.vehicleName}</p>
                                            <div className="flex items-center gap-2 text-slate-400">
                                                <svg width="12" height="12" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2.5">
                                                    <path d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                                </svg>
                                                <span className="text-[10px] font-bold uppercase tracking-wider">
                                                    {new Date(booking.startDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })} – {new Date(booking.endDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}
                                                </span>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-base md:text-lg font-bold text-slate-900 leading-none mb-2">₹{booking.totalAmount}</p>
                                            <span className={`px-2.5 py-1 rounded-lg text-[9px] font-bold uppercase tracking-widest ${statusColor[booking.bookingStatus] || 'bg-slate-100 text-slate-500'}`}>
                                                {booking.bookingStatus}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {/* Sidebar Widget Area */}
                <div className="space-y-6">
                    {/* Promo Widget */}
                    <div className="relative overflow-hidden bg-emerald-600 rounded-2xl p-8 text-white group shadow-xl shadow-emerald-500/20">
                        <div className="absolute top-0 right-0 -translate-y-1/3 translate-x-1/4 w-32 h-32 bg-white/10 rounded-full blur-2xl group-hover:scale-125 transition-transform duration-700" />
                        <div className="relative z-10 text-center md:text-left">
                            <span className="inline-block px-3 py-1 rounded-full bg-white/20 text-white text-[9px] font-bold uppercase tracking-widest mb-4">Share PickNDrop</span>
                            <h3 className="text-2xl font-bold mb-3 leading-tight">Share PickNDrop with <br className="hidden md:block" />your friends</h3>
                            <p className="text-emerald-50 text-sm mb-8 font-medium leading-relaxed opacity-80">Invite your friends to explore vehicles and rentals on PickNDrop.</p>
                            <button onClick={handleShare} className="w-full py-3 rounded-xl bg-white text-emerald-600 font-bold text-sm shadow-lg hover:bg-emerald-50 transition-colors">
                                Share PickNDrop
                            </button>
                        </div>
                    </div>

                    {/* Support Widget */}
                    <div className="bg-white rounded-2xl p-8 border border-slate-100 shadow-sm">
                        <div className="flex items-center gap-4 mb-6">
                            <div className="w-12 h-12 rounded-xl bg-emerald-50 flex items-center justify-center text-2xl shadow-sm border border-emerald-100">🎧</div>
                            <div>
                                <h4 className="font-bold text-slate-900">Help Center</h4>
                                <p className="text-emerald-500 text-[10px] font-bold uppercase tracking-widest">24/7 Assistance</p>
                            </div>
                        </div>
                        <p className="text-slate-500 text-sm mb-8 font-medium leading-relaxed">Having issues with your booking or vehicle? We're here to help.</p>
                        <a href="tel:+917842432439" className="block text-center w-full py-3 rounded-xl border border-slate-200 text-slate-700 font-bold text-sm hover:bg-slate-50 transition-all">
                            Contact Support
                        </a>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default BuyerDashboard;
