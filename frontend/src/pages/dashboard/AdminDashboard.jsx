import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
    BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
    LineChart, Line,
} from 'recharts';
import { adminAPI } from '../../api/services';

const StatCard = ({ icon, label, value, sub, color, delay = 0 }) => (
    <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.3, delay }}
        className="stat-card"
    >
        <div className="flex items-start justify-between mb-4">
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shadow-sm ${color} ring-4 ring-white`}>
                {icon}
            </div>
        </div>
        <div>
            <p className="text-3xl font-black text-slate-800 tracking-tight leading-none mb-1">{value}</p>
            <p className="text-[13px] font-bold text-slate-400 uppercase tracking-wider mb-2">{label}</p>
            <p className="text-[11px] text-slate-400 font-medium leading-tight">{sub}</p>
        </div>
    </motion.div>
);

const AdminDashboard = () => {
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        adminAPI.getDashboard()
            .then((res) => setStats(res.data.data))
            .catch(() => { })
            .finally(() => setLoading(false));
    }, []);

    if (loading) {
        return (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {Array(4).fill(0).map((_, i) => <div key={i} className="skeleton h-44 rounded-[28px]" />)}
            </div>
        );
    }

    const statCards = [
        { icon: '👥', label: 'Users', value: (stats?.users?.total || 0).toLocaleString(), color: 'bg-blue-50 text-blue-600', sub: `${stats?.users?.buyers || 0} buyers · ${stats?.users?.renters || 0} renters` },
        { icon: '🚗', label: 'Vehicles', value: (stats?.vehicles?.total || 0).toLocaleString(), color: 'bg-indigo-50 text-indigo-600', sub: `${stats?.vehicles?.pending || 0} awaiting approval` },
        { icon: '📋', label: 'Bookings', value: (stats?.bookings?.total || 0).toLocaleString(), color: 'bg-emerald-50 text-emerald-600', sub: `${stats?.bookings?.active || 0} journeys in progress` },
        { icon: '💰', label: 'Commission', value: `₹${Math.round(stats?.revenue?.platform || 0).toLocaleString()}`, color: 'bg-amber-50 text-amber-600', sub: `From ₹${Math.round(stats?.revenue?.total || 0).toLocaleString()} total GMV` },
    ];

    const quickLinks = [
        { to: '/admin/vehicles', label: 'Pending Approvals', badge: stats?.vehicles?.pending, icon: '🚗', color: 'text-orange-500', bg: 'bg-orange-50' },
        { to: '/admin/users', label: 'Manage Users', icon: '👥', color: 'text-blue-500', bg: 'bg-blue-50' },
        { to: '/admin/bookings', label: 'All Bookings', icon: '📋', color: 'text-emerald-500', bg: 'bg-emerald-50' },
        { to: '/admin/payments', label: 'Payments', icon: '💳', color: 'text-indigo-500', bg: 'bg-indigo-50' },
        { to: '/admin/payouts', label: 'Payout Queue', icon: '💸', color: 'text-amber-500', bg: 'bg-amber-50' },
    ];

    return (
        <div className="space-y-8">
            <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-black text-slate-800 tracking-tight">System Control Center</h1>
                    <p className="text-slate-500 font-medium">Real-time platform overview & management.</p>
                </div>
                <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="text-[11px] font-black uppercase tracking-widest text-slate-400">Live Status: Operational</span>
                </div>
            </header>

            {/* Stat Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {statCards.map((card, i) => (
                    <StatCard key={card.label} {...card} delay={i * 0.1} />
                ))}
            </div>

            {/* Quick Actions */}
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-6">
                {quickLinks.map((link, i) => (
                    <motion.div key={link.to} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 + i * 0.05 }}>
                        <Link to={link.to} className="group relative bg-white rounded-[24px] p-5 border border-slate-100 shadow-sm flex flex-col items-center text-center transition-all duration-300 hover:shadow-xl hover:shadow-slate-200/50 hover:-translate-y-1">
                            <div className={`w-14 h-14 rounded-2xl ${link.bg} ${link.color} flex items-center justify-center text-2xl mb-4 group-hover:scale-110 transition-transform`}>
                                {link.icon}
                            </div>
                            <h3 className="text-sm font-extrabold text-slate-700 mb-1 group-hover:text-green-600 transition-colors">{link.label}</h3>
                            {link.badge > 0 && (
                                <span className="px-2 py-0.5 rounded-full bg-orange-500 text-white text-[9px] font-black tracking-widest uppercase">
                                    {link.badge} NEW
                                </span>
                            )}
                        </Link>
                    </motion.div>
                ))}
            </div>

            {/* Charts Section */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Bookings Trend */}
                <div className="bg-white rounded-[32px] p-8 border border-slate-100 shadow-sm">
                    <div className="flex items-center justify-between mb-8">
                        <div>
                            <h2 className="text-xl font-extrabold text-slate-800 tracking-tight">Booking Growth</h2>
                            <p className="text-slate-400 text-xs font-bold uppercase tracking-widest">Monthly volume</p>
                        </div>
                        <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
                            <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2.5">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                            </svg>
                        </div>
                    </div>

                    {stats?.bookingTrend?.length > 0 ? (
                        <div className="h-[280px] w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={stats.bookingTrend} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                                    <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 700, fill: '#64748B' }} dy={10} />
                                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 700, fill: '#64748B' }} />
                                    <Tooltip
                                        cursor={{ fill: '#F8FAFC' }}
                                        contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 25px rgba(0,0,0,0.1)', fontWeight: 700 }}
                                    />
                                    <Bar dataKey="count" fill="#10B981" radius={[8, 8, 0, 0]} barSize={32} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    ) : (
                        <div className="h-[280px] flex items-center justify-center bg-slate-50 rounded-3xl border border-dashed border-slate-200 text-slate-400 text-sm font-bold uppercase tracking-widest">Awaiting Data</div>
                    )}
                </div>

                {/* Revenue Trend */}
                <div className="bg-slate-900 rounded-[32px] p-8 text-white shadow-2xl shadow-slate-900/20 relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-green-500/10 rounded-full blur-[100px]" />

                    <div className="relative z-10 flex items-center justify-between mb-8">
                        <div>
                            <h2 className="text-xl font-extrabold tracking-tight">GMV Analysis</h2>
                            <p className="text-white/40 text-xs font-bold uppercase tracking-widest">Monthly Revenue (₹)</p>
                        </div>
                        <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-green-400">
                            <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2.5">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                        </div>
                    </div>

                    {stats?.bookingTrend?.length > 0 ? (
                        <div className="h-[280px] w-full relative z-10">
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={stats.bookingTrend} margin={{ top: 0, right: 0, left: -10, bottom: 0 }}>
                                    <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 700, fill: 'rgba(255,255,255,0.4)' }} dy={10} />
                                    <Tooltip
                                        contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 25px rgba(0,0,0,0.5)', background: '#0F172A', color: '#fff' }}
                                        itemStyle={{ color: '#10B981' }}
                                    />
                                    <Line type="monotone" dataKey="revenue" stroke="#10B981" strokeWidth={4} dot={{ r: 6, fill: '#10B981', strokeWidth: 4, stroke: 'rgba(16,185,129,0.2)' }} activeDot={{ r: 8 }} />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                    ) : (
                        <div className="h-[280px] flex items-center justify-center bg-white/5 rounded-3xl border border-dashed border-white/10 text-white/30 text-sm font-bold uppercase tracking-widest">Awaiting Growth</div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default AdminDashboard;
