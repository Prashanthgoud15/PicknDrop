import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { adminAPI } from '../../../api/services';
import toast from 'react-hot-toast';

const METHOD_STYLE = {
    razorpay: { bg: 'bg-blue-100 text-blue-700', label: '💳 Razorpay' },
    cash: { bg: 'bg-slate-100 text-slate-700', label: '💵 Cash' },
};

const STATUS_STYLE = {
    paid: { bg: 'bg-emerald-100 text-emerald-700', label: 'Paid' },
    pending: { bg: 'bg-amber-100 text-amber-700', label: 'Pending' },
    failed: { bg: 'bg-red-100 text-red-600', label: 'Failed' },
    refunded: { bg: 'bg-purple-100 text-purple-700', label: 'Refunded' },
};

const PAYOUT_STYLE = {
    released: { bg: 'bg-emerald-100 text-emerald-700', label: 'Released' },
    held: { bg: 'bg-amber-100 text-amber-700', label: 'Held' },
    not_eligible: { bg: 'bg-slate-100 text-slate-600', label: 'Not Eligible' },
};

const formatDate = (d) => d ? new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';
const formatCurr = (n) => `₹${(n || 0).toLocaleString('en-IN')}`;

const PaymentsPage = () => {
    const [payments, setPayments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [refunding, setRefunding] = useState(null);
    const [releasing, setReleasing] = useState(null);
    const [commissionRate, setCommissionRate] = useState(0.1);

    useEffect(() => {
        Promise.all([
            adminAPI.getPayments(),
            adminAPI.getPublicStats(),
        ])
            .then(([paymentsRes, statsRes]) => {
                setPayments(paymentsRes.data.data?.payments || paymentsRes.data.data || []);
                const rate = statsRes.data?.data?.commissionRate;
                if (Number.isFinite(rate)) {
                    setCommissionRate(rate);
                }
            })
            .catch(() => toast.error('Failed to load payments'))
            .finally(() => setLoading(false));
    }, []);

    const handleRefund = async (p) => {
        if (!window.confirm(`Refund ₹${p.amount?.toLocaleString()} to ${p.userId?.name}? This cannot be undone.`)) return;
        setRefunding(p._id);
        try {
            await adminAPI.refundPayment(p._id);
            setPayments(ps => ps.map(x => x._id === p._id ? { ...x, status: 'refunded' } : x));
            toast.success('Refund initiated successfully');
        } catch (err) {
            toast.error(err?.response?.data?.message || 'Refund failed');
        } finally {
            setRefunding(null);
        }
    };

    const handleReleasePayout = async (p) => {
        const booking = p.bookingId;
        if (!booking?._id) {
            toast.error('Booking details not found for payout release');
            return;
        }
        const releasable = booking.baseAmount || 0;
        if (!window.confirm(`Release renter payout ${formatCurr(releasable)} for this booking?`)) return;

        setReleasing(p._id);
        try {
            await adminAPI.releasePayout(booking._id, { amount: releasable, note: 'Released from admin payments panel' });
            setPayments((items) => items.map((x) => (
                x.bookingId?._id === booking._id
                    ? {
                        ...x,
                        bookingId: {
                            ...x.bookingId,
                            payout: {
                                ...(x.bookingId?.payout || {}),
                                status: 'released',
                                releasedAmount: releasable,
                                releasedAt: new Date().toISOString(),
                            },
                        },
                    }
                    : x
            )));
            toast.success('Renter payout released successfully');
        } catch (err) {
            toast.error(err?.response?.data?.message || 'Payout release failed');
        } finally {
            setReleasing(null);
        }
    };

    const filtered = payments.filter(p => {
        const q = search.toLowerCase();
        const matchSearch = !q
            || p.bookingId?.vehicleId?.vehicleName?.toLowerCase().includes(q)
            || p.userId?.name?.toLowerCase().includes(q)
            || p.razorpayPaymentId?.toLowerCase().includes(q);
        const matchStatus = statusFilter === 'all' || p.status === statusFilter;
        return matchSearch && matchStatus;
    });

    const totalRevenue = payments.filter(p => p.status === 'paid').reduce((s, p) => s + (p.amount || 0), 0);
    const platformShare = totalRevenue * commissionRate;

    if (loading) return (
        <div className="flex items-center justify-center py-32">
            <div className="w-10 h-10 border-4 border-yellow-400 border-t-transparent rounded-full animate-spin" />
        </div>
    );

    return (
        <div>
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h1 className="text-2xl font-black text-slate-900">Payments</h1>
                    <p className="text-sm text-slate-500 mt-0.5">{payments.length} transactions</p>
                </div>
            </div>

            {/* KPI strip */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
                <div className="bg-emerald-500 rounded-2xl p-5 text-white shadow-md shadow-emerald-200">
                    <p className="text-xs font-bold uppercase tracking-widest opacity-70 mb-1">Total GMV</p>
                    <p className="text-2xl font-black">{formatCurr(totalRevenue)}</p>
                </div>
                <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm">
                    <p className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-1">Platform Revenue ({Math.round(commissionRate * 100)}%)</p>
                    <p className="text-2xl font-black text-slate-900">{formatCurr(platformShare)}</p>
                </div>
                <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm">
                    <p className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-1">Failed Transactions</p>
                    <p className="text-2xl font-black text-red-500">{payments.filter(p => p.status === 'failed').length}</p>
                </div>
            </div>

            {/* Filters */}
            <div className="flex flex-col sm:flex-row gap-3 mb-6">
                <input value={search} onChange={e => setSearch(e.target.value)}
                    placeholder="🔍 Search by vehicle, user or transaction ID..."
                    className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-medium focus:outline-none focus:border-yellow-400" />
                <div className="flex gap-2">
                    {['all', 'paid', 'pending', 'failed', 'refunded'].map(s => (
                        <button key={s} onClick={() => setStatusFilter(s)}
                            className={`px-3 py-2 rounded-xl text-xs font-bold capitalize transition-all ${statusFilter === s ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}>
                            {s}
                        </button>
                    ))}
                </div>
            </div>

            {/* Table */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead>
                            <tr className="border-b border-slate-100">
                                {['Transaction ID', 'User', 'Vehicle', 'Amount', 'Method', 'Date', 'Payment', 'Payout', 'Action'].map(h => (
                                    <th key={h} className="text-left text-xs font-bold text-slate-400 uppercase tracking-wide px-5 py-3">{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                            {filtered.length === 0 ? (
                                <tr><td colSpan={9} className="text-center py-16 text-slate-400 font-medium">No payments found</td></tr>
                            ) : filtered.map((p, i) => {
                                const st = STATUS_STYLE[p.status] || STATUS_STYLE.pending;
                                const mtd = METHOD_STYLE[p.paymentMethod] || METHOD_STYLE.cash;
                                const payoutState = p.bookingId?.payout?.status || 'not_eligible';
                                const payoutBadge = PAYOUT_STYLE[payoutState] || PAYOUT_STYLE.not_eligible;
                                const paymentType = p?.notes?.paymentType || 'booking_initial';
                                const canReleasePayout = (
                                    p.status === 'paid'
                                    && p.bookingId?.bookingStatus === 'completed'
                                    && payoutState !== 'released'
                                    && paymentType !== 'extension_topup'
                                );
                                return (
                                    <motion.tr key={p._id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.015 }}
                                        className="hover:bg-slate-50/50 transition-colors">
                                        <td className="px-5 py-3">
                                            <p className="text-[11px] font-mono text-slate-500 truncate max-w-30">{p.razorpayPaymentId || p._id?.slice(-8) || '—'}</p>
                                        </td>
                                        <td className="px-5 py-3">
                                            <p className="text-sm font-bold text-slate-900">{p.userId?.name || '—'}</p>
                                            <p className="text-xs text-slate-400">{p.userId?.email}</p>
                                        </td>
                                        <td className="px-5 py-3">
                                            <p className="text-sm font-medium text-slate-700">{p.bookingId?.vehicleId?.vehicleName || '—'}</p>
                                        </td>
                                        <td className="px-5 py-3 font-black text-slate-900">{formatCurr(p.amount)}</td>
                                        <td className="px-5 py-3">
                                            <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${mtd.bg}`}>{mtd.label}</span>
                                        </td>
                                        <td className="px-5 py-3 text-xs text-slate-500">{formatDate(p.createdAt)}</td>
                                        <td className="px-5 py-3">
                                            <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${st.bg}`}>{st.label}</span>
                                        </td>
                                        <td className="px-5 py-3">
                                            <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${payoutBadge.bg}`}>{payoutBadge.label}</span>
                                        </td>
                                        <td className="px-5 py-3">
                                            <div className="flex items-center gap-2">
                                                {canReleasePayout && (
                                                    <button
                                                        onClick={() => handleReleasePayout(p)}
                                                        disabled={releasing === p._id}
                                                        className="text-xs font-bold px-3 py-1.5 rounded-lg bg-emerald-100 text-emerald-700 hover:bg-emerald-200 transition-all disabled:opacity-60"
                                                    >
                                                        {releasing === p._id ? '...' : 'Release'}
                                                    </button>
                                                )}
                                                {p.status === 'paid' && (
                                                    <button onClick={() => handleRefund(p)} disabled={refunding === p._id}
                                                        className="text-xs font-bold px-3 py-1.5 rounded-lg bg-purple-100 text-purple-700 hover:bg-purple-200 transition-all disabled:opacity-60">
                                                        {refunding === p._id ? '...' : 'Refund'}
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </motion.tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default PaymentsPage;
