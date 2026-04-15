import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { useAuth } from '../../context/AuthContext';
import { bookingAPI, vehicleAPI } from '../../api/services';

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

const RenterDashboard = () => {
    const { user } = useAuth();
    const [earnings, setEarnings] = useState({ totalEarnings: 0, totalBookings: 0, earningsChart: [] });
    const [vehicles, setVehicles] = useState([]);
    const [pendingRequests, setPendingRequests] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        Promise.all([
            bookingAPI.getEarnings(),
            vehicleAPI.getMyVehicles(),
            bookingAPI.getRenterBookings({ status: 'pending', limit: 5 }),
        ]).then(([earnRes, vehicleRes, bookRes]) => {
            setEarnings(earnRes.data.data || {});
            setVehicles(vehicleRes.data.data?.vehicles || []);
            setPendingRequests(bookRes.data.data || []);
        }).catch(() => { }).finally(() => setLoading(false));
    }, []);

    const stats = [
        { icon: '💰', label: 'Paid To You', value: `₹${(earnings.totalEarnings || 0).toLocaleString()}`, color: 'bg-emerald-50 text-emerald-600', link: '/renter/earnings', delay: 0.1 },
        { icon: '⏳', label: 'Held Settlement', value: `₹${(earnings.heldEarnings || 0).toLocaleString()}`, color: 'bg-blue-50 text-blue-600', link: '/renter/earnings', delay: 0.2 },
        { icon: '📊', label: 'Est. Total Payout', value: `₹${(earnings.estimatedPayout || 0).toLocaleString()}`, color: 'bg-indigo-50 text-indigo-600', link: '/renter/earnings', delay: 0.3 },
        { icon: '🚗', label: 'Active Fleet', value: vehicles.length, color: 'bg-amber-50 text-amber-600', link: '/renter/vehicles', delay: 0.4 },
    ];

    if (loading) {
        return (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {Array(4).fill(0).map((_, i) => <div key={i} className="h-32 bg-slate-50 rounded-2xl animate-pulse" />)}
            </div>
        );
    }

    return (
        <div className="space-y-8 pb-12">
            {/* Header section */}
            <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl md:text-3xl font-bold text-slate-900 tracking-tight">Host Console</h1>
                    <p className="text-slate-500 text-sm md:text-base font-medium">Monitoring your performance and fleet health.</p>
                </div>
                <div className="flex items-center gap-3">
                    <Link to="/renter/add-vehicle" className="bg-emerald-500 hover:bg-emerald-600 text-white px-6 py-2.5 rounded-xl font-bold text-sm shadow-lg shadow-emerald-500/20 transition-all">
                        + List New Vehicle
                    </Link>
                </div>
            </header>

            {/* KYC Warning */}
            {!user?.isKYCSubmitted && (
                <motion.div
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="bg-amber-50 rounded-2xl p-6 border border-amber-100 flex flex-col md:flex-row items-center gap-6"
                >
                    <div className="w-14 h-14 rounded-xl bg-white shadow-sm flex items-center justify-center text-2xl shrink-0 border border-amber-100">🛡️</div>
                    <div className="flex-1 text-center md:text-left">
                        <h3 className="text-lg font-bold text-amber-900">Final Step: Identity Verification</h3>
                        <p className="text-amber-800/70 text-sm font-medium">Unlock earnings by completing your KYC process today.</p>
                    </div>
                    <Link to="/renter/profile" className="w-full md:w-auto px-8 py-3 rounded-xl bg-amber-900 text-white font-bold text-sm hover:opacity-90 transition-all text-center">
                        Verify Now
                    </Link>
                </motion.div>
            )}

            {/* Stats Grid */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
                {stats.map((stat) => (
                    <StatCard key={stat.label} {...stat} />
                ))}
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
                {/* Earnings Area Chart */}
                <div className="bg-white rounded-2xl p-6 md:p-8 border border-slate-100 shadow-sm relative overflow-hidden group">
                    <div className="flex items-center justify-between mb-10">
                        <div>
                            <h2 className="text-xl font-bold text-slate-900 tracking-tight">Income Analytics</h2>
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mt-1">Growth Forecast</p>
                        </div>
                        <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600 border border-emerald-100">📈</div>
                    </div>

                    {earnings.earningsChart?.length > 0 ? (
                        <div className="h-[280px] w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={earnings.earningsChart} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                                    <defs>
                                        <linearGradient id="renterEarnGrad" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#10B981" stopOpacity={0.15} />
                                            <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                    <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 600, fill: '#94a3b8' }} dy={10} />
                                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 600, fill: '#94a3b8' }} tickFormatter={(v) => `₹${v / 1000}k`} />
                                    <Tooltip
                                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 25px rgba(0,0,0,0.05)', fontWeight: 600, fontSize: '12px' }}
                                    />
                                    <Area type="monotone" dataKey="amount" stroke="#10B981" strokeWidth={3} fill="url(#renterEarnGrad)" activeDot={{ r: 6, strokeWidth: 0 }} />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    ) : (
                        <div className="h-[280px] flex items-center justify-center bg-slate-50 rounded-2xl border border-dashed border-slate-200 text-slate-400 text-sm font-bold uppercase tracking-widest">Waiting for first rental</div>
                    )}
                </div>

                {/* Pending Requests */}
                <div className="bg-emerald-900 rounded-2xl p-6 md:p-8 text-white relative overflow-hidden shadow-xl shadow-emerald-900/10">
                    <div className="absolute top-0 right-0 w-48 h-48 bg-white/10 rounded-full blur-[80px]" />
                    <div className="relative z-10 flex items-center justify-between mb-8">
                        <div>
                            <h2 className="text-xl font-bold tracking-tight">Booking Requests</h2>
                            <p className="text-emerald-100/50 text-[10px] font-bold uppercase tracking-[0.2em] mt-1">Pending Approval</p>
                        </div>
                        <Link to="/renter/bookings" className="w-10 h-10 rounded-xl bg-white/10 border border-white/10 flex items-center justify-center text-white hover:bg-white/20 transition-all">
                            <svg width="18" height="18" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2.5">
                                <path d="M5 12h14M12 5l7 7-7 7" />
                            </svg>
                        </Link>
                    </div>

                    {pendingRequests.length === 0 ? (
                        <div className="h-[280px] flex flex-col items-center justify-center text-white/20">
                            <div className="w-16 h-16 rounded-2xl bg-white/5 flex items-center justify-center text-3xl mb-4">📫</div>
                            <p className="text-xs font-bold uppercase tracking-widest">No pending requests</p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {pendingRequests.map((booking) => (
                                <div key={booking._id} className="group flex items-center gap-4 p-4 rounded-xl bg-white/5 border border-white/5 hover:bg-white/10 transition-all cursor-pointer">
                                    <div className="w-12 h-12 rounded-lg bg-emerald-800 border border-white/10 p-0.5 shrink-0 overflow-hidden shadow-sm">
                                        {booking.userId?.profileImage ? (
                                            <img src={booking.userId.profileImage} alt="" className="w-full h-full object-cover rounded-md" />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center bg-emerald-500/20 text-emerald-400 font-bold text-sm rounded-md">{booking.userId?.name?.[0]}</div>
                                        )}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="font-bold text-white text-sm truncate">{booking.userId?.name}</p>
                                        <p className="text-emerald-200/40 text-[11px] font-medium truncate mt-0.5">{booking.vehicleId?.vehicleName} • {new Date(booking.startDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}</p>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-base font-bold text-emerald-400">₹{booking.totalAmount}</p>
                                        <span className="text-[9px] font-bold uppercase tracking-widest text-emerald-200/30">Action Required</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Fleet Management */}
            <div className="bg-white rounded-2xl p-6 md:p-8 border border-slate-100 shadow-sm">
                <div className="flex items-center justify-between mb-8">
                    <div>
                        <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Fleet Management</h2>
                        <p className="text-slate-400 text-xs font-bold uppercase tracking-widest mt-1">Currently monitoring {vehicles.length} listings</p>
                    </div>
                </div>

                {vehicles.length === 0 ? (
                    <div className="text-center py-20 bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200">
                        <div className="w-20 h-20 rounded-full bg-white flex items-center justify-center text-4xl mx-auto mb-6 shadow-sm">🏎️</div>
                        <h3 className="text-lg font-bold text-slate-900 mb-2">Ready to list your first vehicle?</h3>
                        <p className="text-slate-500 text-sm mb-8 max-w-[280px] mx-auto font-medium leading-relaxed">Join 500+ successful hosts and start earning from your idle vehicle today.</p>
                        <Link to="/renter/add-vehicle" className="bg-emerald-500 hover:bg-emerald-600 text-white px-10 py-3 rounded-xl shadow-lg shadow-emerald-500/20 font-bold text-sm transition-all inline-block uppercase tracking-wider">Start Listing</Link>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {vehicles.slice(0, 6).map((v) => (
                            <Link key={v._id} to={`/renter/vehicles`} className="group p-4 rounded-2xl bg-slate-50 border border-slate-50 hover:bg-white hover:border-emerald-100 hover:shadow-xl hover:shadow-emerald-900/5 transition-all duration-300">
                                <div className="aspect-[4/3] rounded-xl overflow-hidden mb-4 relative shadow-sm">
                                    <img src={v.images?.[0] || '/placeholder-vehicle.jpg'} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                                    <div className="absolute top-3 left-3">
                                        <span className={`px-2.5 py-1 rounded-lg text-[9px] font-bold uppercase tracking-widest shadow-lg ${v.isApproved ? 'bg-emerald-500 text-white' : 'bg-amber-400 text-white'}`}>
                                            {v.isApproved ? 'Verified' : 'Pending'}
                                        </span>
                                    </div>
                                </div>
                                <div className="px-1">
                                    <h4 className="font-bold text-slate-900 truncate mb-1">{v.vehicleName}</h4>
                                    <div className="flex items-center justify-between">
                                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{v.brand}</span>
                                        <span className="text-sm font-bold text-emerald-600">₹{v.pricePerDay}<span className="text-[10px] text-slate-400 font-medium">/day</span></span>
                                    </div>
                                </div>
                            </Link>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default RenterDashboard;
