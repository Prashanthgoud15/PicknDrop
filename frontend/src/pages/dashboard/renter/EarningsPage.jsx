import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { bookingAPI } from '../../../api/services';
import toast from 'react-hot-toast';

const formatDate = (d) => d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

const StatCard = ({ icon, label, value, sub, color, delay = 0 }) => (
    <motion.div
        initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay }}
        className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6"
    >
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-xl mb-4 ${color}`}>{icon}</div>
        <p className="text-2xl font-black text-slate-900">{value}</p>
        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">{label}</p>
        {sub && <p className="text-xs text-slate-400 mt-1">{sub}</p>}
    </motion.div>
);

const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
    return (
        <div className="bg-slate-900 text-white px-3 py-2 rounded-xl text-xs shadow-xl">
            <p className="font-bold">{label}</p>
            <p className="text-emerald-400 font-black">₹{payload[0]?.value?.toLocaleString()}</p>
        </div>
    );
};

const EarningsPage = () => {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        bookingAPI.getEarnings()
            .then(res => setData(res.data.data))
            .catch(() => toast.error('Failed to load earnings'))
            .finally(() => setLoading(false));
    }, []);

    if (loading) return (
        <div className="flex items-center justify-center py-32">
            <div className="w-10 h-10 border-4 border-yellow-400 border-t-transparent rounded-full animate-spin" />
        </div>
    );

    const stats = [
        {
            icon: '💰',
            label: 'Paid To You',
            value: `₹${(data?.totalEarnings || 0).toLocaleString()}`,
            sub: `Held by platform: ₹${(data?.heldEarnings || 0).toLocaleString()}`,
            color: 'bg-emerald-50 text-emerald-600',
            delay: 0.1,
        },
        {
            icon: '📦',
            label: 'Completed Trips',
            value: data?.completedBookings || 0,
            sub: `Open paid trips: ${(data?.approvedBookings || 0) + (data?.activeBookings || 0) + (data?.overdueBookings || 0)}`,
            color: 'bg-blue-50 text-blue-600',
            delay: 0.2,
        },
        {
            icon: '🚗',
            label: 'Active / Overdue',
            value: `${data?.activeBookings || 0} / ${data?.overdueBookings || 0}`,
            sub: `Approved waiting pickup: ${data?.approvedBookings || 0}`,
            color: 'bg-indigo-50 text-indigo-600',
            delay: 0.3,
        },
        {
            icon: '📈',
            label: 'Est. Total Payout',
            value: `₹${(data?.estimatedPayout || 0).toLocaleString()}`,
            sub: `Open paid trips: ₹${(data?.pendingEarnings || 0).toLocaleString()}`,
            color: 'bg-amber-50 text-amber-600',
            delay: 0.4,
        },
    ];

    const chartData = (data?.earningsChart || []).map(d => {
        const [year, mon] = (d.month || '').split('-');
        const monthNames = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        return {
            month: mon ? `${monthNames[parseInt(mon, 10)] || mon} ${year || ''}`.trim() : '—',
            earnings: d.amount || 0,
        };
    });

    return (
        <div>
            <div className="mb-6">
                <h1 className="text-2xl font-black text-slate-900">Earnings</h1>
                <p className="text-sm text-slate-500 mt-0.5">Track your rental income and booking history</p>
            </div>

            {/* Stat cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                {stats.map((s, i) => <StatCard key={i} {...s} />)}
            </div>

            {/* Chart */}
            {chartData.length > 0 && (
                <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 mb-8">
                    <h2 className="font-bold text-slate-900 mb-6">Monthly Earnings</h2>
                    <ResponsiveContainer width="100%" height={220}>
                        <AreaChart data={chartData}>
                            <defs>
                                <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#22C55E" stopOpacity={0.2} />
                                    <stop offset="95%" stopColor="#22C55E" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                            <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                            <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} tickFormatter={v => `₹${(v / 1000).toFixed(0)}k`} />
                            <Tooltip content={<CustomTooltip />} />
                            <Area type="monotone" dataKey="earnings" stroke="#22C55E" strokeWidth={2.5} fill="url(#g)" dot={{ fill: '#22C55E', r: 4 }} />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
            )}

            {/* Recent payouts table */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
                <h2 className="font-bold text-slate-900 mb-4">Recent Completed Bookings</h2>
                {(data?.recentBookings || []).length === 0 ? (
                    <div className="text-center py-10">
                        <div className="text-4xl mb-3">📭</div>
                        <p className="text-slate-500 text-sm">No completed bookings yet</p>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {(data?.recentBookings || []).map((b, i) => (
                            <div key={b._id || i} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 bg-slate-200 rounded-xl overflow-hidden flex-shrink-0">
                                        {b.vehicleId?.images?.[0]
                                            ? <img src={b.vehicleId.images[0]} alt="" className="w-full h-full object-cover" />
                                            : <div className="w-full h-full flex items-center justify-center text-lg">🚗</div>
                                        }
                                    </div>
                                    <div>
                                        <p className="text-sm font-bold text-slate-900">{b.vehicleId?.brand} {b.vehicleId?.vehicleName}</p>
                                        <p className="text-xs text-slate-500">{formatDate(b.startDate)} – {formatDate(b.endDate)}</p>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <span className="text-sm font-black text-emerald-600 block">+₹{(b.baseAmount || 0).toLocaleString()}</span>
                                    <span className={`text-[10px] font-bold uppercase tracking-wider ${b.payout?.status === 'released' ? 'text-emerald-600' : 'text-amber-600'}`}>
                                        {b.payout?.status === 'released' ? 'Released' : 'Held'}
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default EarningsPage;
