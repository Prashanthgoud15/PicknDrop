import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { adminAPI } from '../../../api/services';
import toast from 'react-hot-toast';

const STATUS_STYLE = {
    pending: { bg: 'bg-amber-100 text-amber-700', label: 'Pending' },
    approved: { bg: 'bg-blue-100 text-blue-700', label: 'Approved' },
    active: { bg: 'bg-indigo-100 text-indigo-700', label: 'Active' },
    overdue: { bg: 'bg-red-100 text-red-700', label: 'Overdue' },
    disputed: { bg: 'bg-fuchsia-100 text-fuchsia-700', label: 'Disputed' },
    rejected: { bg: 'bg-slate-100 text-slate-500', label: 'Rejected' },
    completed: { bg: 'bg-emerald-100 text-emerald-700', label: 'Completed' },
    cancelled: { bg: 'bg-red-100 text-red-500', label: 'Cancelled' },
};

const formatDate = (d) => d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
const formatDateTime = (d) => d ? new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';
const formatCurr = (n) => `₹${(n || 0).toLocaleString('en-IN')}`;

const AllBookingsPage = () => {
    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [resolvingId, setResolvingId] = useState(null);
    const [selectedBooking, setSelectedBooking] = useState(null);
    const [finalStatus, setFinalStatus] = useState('completed');
    const [resolutionNote, setResolutionNote] = useState('');

    const fetchBookings = async () => {
        try {
            setLoading(true);
            const params = statusFilter === 'all' ? {} : { status: statusFilter };
            const res = await adminAPI.getBookings(params);
            setBookings(res.data.data?.bookings || res.data.data || []);
        } catch {
            toast.error('Failed to load bookings');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchBookings();
    }, [statusFilter]); // eslint-disable-line react-hooks/exhaustive-deps

    const openResolveModal = (booking) => {
        setSelectedBooking(booking);
        setFinalStatus('completed');
        setResolutionNote(booking?.dispute?.resolutionNote || 'Resolved after admin verification');
    };

    const closeResolveModal = () => {
        setSelectedBooking(null);
        setFinalStatus('completed');
        setResolutionNote('');
    };

    const resolveDispute = async () => {
        if (!selectedBooking) return;
        if (!resolutionNote.trim()) {
            toast.error('Resolution note is required');
            return;
        }

        setResolvingId(selectedBooking._id);
        try {
            const res = await adminAPI.resolveDispute(selectedBooking._id, { finalStatus, resolutionNote: resolutionNote.trim() });
            const updated = res.data.data.booking;
            setBookings((prev) => prev.map((x) => (x._id === updated._id ? updated : x)));
            toast.success('Dispute resolved');
            closeResolveModal();
        } catch (err) {
            toast.error(err?.response?.data?.message || 'Failed to resolve dispute');
        } finally {
            setResolvingId(null);
        }
    };

    const filtered = bookings.filter(b => {
        const q = search.toLowerCase();
        const matchSearch = !q
            || b.vehicleId?.vehicleName?.toLowerCase().includes(q)
            || b.userId?.name?.toLowerCase().includes(q)
            || b.userId?.email?.toLowerCase().includes(q)
            || b.renterId?.name?.toLowerCase().includes(q)
            || b.renterId?.email?.toLowerCase().includes(q);
        const matchStatus = statusFilter === 'all' || b.bookingStatus === statusFilter;
        return matchSearch && matchStatus;
    });

    const totalGMV = filtered.reduce((sum, b) => sum + (b.totalAmount || 0), 0);
    const openDisputes = bookings.filter((b) => b.dispute?.isDisputed || b.bookingStatus === 'disputed').length;

    if (loading) return (
        <div className="flex items-center justify-center py-32">
            <div className="w-10 h-10 border-4 border-yellow-400 border-t-transparent rounded-full animate-spin" />
        </div>
    );

    return (
        <div>
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h1 className="text-2xl font-black text-slate-900">All Bookings</h1>
                    <p className="text-sm text-slate-500 mt-0.5">{bookings.length} total bookings · GMV {formatCurr(bookings.reduce((s, b) => s + (b.totalAmount || 0), 0))}</p>
                </div>
                <div className="px-3 py-2 rounded-xl bg-fuchsia-50 border border-fuchsia-200">
                    <p className="text-xs font-bold text-fuchsia-700">Open Disputes</p>
                    <p className="text-lg font-black text-fuchsia-700 leading-tight">{openDisputes}</p>
                </div>
            </div>

            {/* Filters */}
            <div className="flex flex-col sm:flex-row gap-3 mb-6">
                <input value={search} onChange={e => setSearch(e.target.value)}
                    placeholder="🔍 Search by vehicle, buyer, renter, email..."
                    className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-medium focus:outline-none focus:border-yellow-400" />
                <div className="flex flex-wrap gap-2">
                    {['all', 'pending', 'approved', 'active', 'overdue', 'disputed', 'completed', 'cancelled', 'rejected'].map(s => (
                        <button key={s} onClick={() => setStatusFilter(s)}
                            className={`px-3 py-2 rounded-xl text-xs font-bold capitalize transition-all ${statusFilter === s ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}>
                            {s}
                        </button>
                    ))}
                </div>
            </div>

            {/* Summary bar */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-6">
                {['pending', 'approved', 'active', 'overdue', 'disputed'].map(s => (
                    <div key={s} className="bg-white rounded-xl border border-slate-100 p-4 shadow-sm">
                        <p className="text-xl font-black text-slate-900">{bookings.filter(b => b.bookingStatus === s).length}</p>
                        <p className={`text-xs font-bold mt-0.5 capitalize ${STATUS_STYLE[s]?.bg.split(' ')[1]}`}>{s}</p>
                    </div>
                ))}
            </div>

            {/* Table */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead>
                            <tr className="border-b border-slate-100">
                                {['Vehicle', 'Buyer', 'Renter', 'Dates', 'Amount', 'Status', 'Dispute', 'Actions'].map(h => (
                                    <th key={h} className="text-left text-xs font-bold text-slate-400 uppercase tracking-wide px-5 py-3">{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                            {filtered.length === 0 ? (
                                <tr><td colSpan={8} className="text-center py-16 text-slate-400 font-medium">No bookings found</td></tr>
                            ) : filtered.map((b, i) => {
                                const st = STATUS_STYLE[b.bookingStatus] || STATUS_STYLE.pending;
                                return (
                                    <motion.tr key={b._id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.015 }}
                                        className="hover:bg-slate-50/50 transition-colors">
                                        <td className="px-5 py-3">
                                            <div className="flex items-center gap-2">
                                                {b.vehicleId?.images?.[0]
                                                    ? <img src={b.vehicleId.images[0]} alt="" className="w-9 h-9 rounded-lg object-cover" />
                                                    : <div className="w-9 h-9 rounded-lg bg-slate-100 flex items-center justify-center text-lg">🚗</div>}
                                                <div>
                                                    <p className="text-sm font-bold text-slate-900">{b.vehicleId?.vehicleName || 'N/A'}</p>
                                                    <p className="text-[10px] text-slate-400 capitalize">{b.vehicleId?.type}</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-5 py-3">
                                            <p className="text-sm font-bold text-slate-900">{b.userId?.name || '—'}</p>
                                            <p className="text-xs text-slate-400">{b.userId?.email || '—'}</p>
                                        </td>
                                        <td className="px-5 py-3">
                                            <p className="text-sm font-bold text-slate-900">{b.renterId?.name || '—'}</p>
                                            <p className="text-xs text-slate-400">{b.renterId?.email || '—'}</p>
                                        </td>
                                        <td className="px-5 py-3">
                                            <p className="text-xs font-bold text-slate-700">{formatDate(b.startDate)}</p>
                                            <p className="text-xs text-slate-400">→ {formatDate(b.endDate)}</p>
                                        </td>
                                        <td className="px-5 py-3">
                                            <p className="text-sm font-black text-slate-900">{formatCurr(b.totalAmount)}</p>
                                        </td>
                                        <td className="px-5 py-3">
                                            <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${st.bg}`}>{st.label}</span>
                                        </td>
                                        <td className="px-5 py-3">
                                            {b.dispute?.isDisputed || b.bookingStatus === 'disputed' ? (
                                                <div>
                                                    <p className="text-xs font-bold text-fuchsia-700">Open</p>
                                                    <p className="text-[10px] text-slate-500 max-w-[220px] truncate">{b.dispute?.reason || 'No reason provided'}</p>
                                                    <p className="text-[10px] text-slate-400 mt-0.5">Raised: {formatDateTime(b.dispute?.raisedAt)}</p>
                                                </div>
                                            ) : b.dispute?.resolvedAt ? (
                                                <div>
                                                    <p className="text-xs font-bold text-emerald-700">Resolved</p>
                                                    <p className="text-[10px] text-slate-400 mt-0.5">Resolved: {formatDateTime(b.dispute.resolvedAt)}</p>
                                                </div>
                                            ) : (
                                                <span className="text-xs text-slate-400">—</span>
                                            )}
                                        </td>
                                        <td className="px-5 py-3">
                                            {(b.dispute?.isDisputed || b.bookingStatus === 'disputed') ? (
                                                <button
                                                    onClick={() => openResolveModal(b)}
                                                    disabled={resolvingId === b._id}
                                                    className="text-xs font-bold px-3 py-1.5 rounded-lg bg-fuchsia-100 text-fuchsia-700 hover:bg-fuchsia-200 disabled:opacity-60"
                                                >
                                                    {resolvingId === b._id ? 'Resolving...' : 'Resolve'}
                                                </button>
                                            ) : (
                                                <span className="text-xs text-slate-400">—</span>
                                            )}
                                        </td>
                                    </motion.tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
                {filtered.length > 0 && (
                    <div className="px-5 py-4 border-t border-slate-100 flex justify-between items-center">
                        <span className="text-xs text-slate-400 font-medium">{filtered.length} bookings shown</span>
                        <span className="text-sm font-black text-slate-900">Total: {formatCurr(totalGMV)}</span>
                    </div>
                )}
            </div>

            {selectedBooking && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/40" onClick={closeResolveModal} />
                    <div className="relative z-10 w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 p-6">
                        <h3 className="text-xl font-black text-slate-900">Resolve Dispute</h3>
                        <p className="text-sm text-slate-500 mt-1">
                            Booking #{selectedBooking._id?.slice(-6).toUpperCase()} · {selectedBooking.vehicleId?.brand} {selectedBooking.vehicleId?.vehicleName}
                        </p>

                        <div className="mt-4 p-3 rounded-xl bg-fuchsia-50 border border-fuchsia-100">
                            <p className="text-xs font-bold text-fuchsia-700">Dispute Reason</p>
                            <p className="text-sm text-slate-700 mt-1">{selectedBooking.dispute?.reason || 'No reason provided'}</p>
                            <p className="text-[11px] text-slate-500 mt-2">Raised at: {formatDateTime(selectedBooking.dispute?.raisedAt)}</p>
                        </div>

                        <div className="mt-4">
                            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">Final Status</label>
                            <select
                                value={finalStatus}
                                onChange={(e) => setFinalStatus(e.target.value)}
                                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm font-medium focus:outline-none focus:border-fuchsia-400"
                            >
                                {['completed', 'cancelled', 'active', 'overdue'].map((s) => (
                                    <option key={s} value={s}>{s}</option>
                                ))}
                            </select>
                        </div>

                        <div className="mt-4">
                            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">Resolution Note</label>
                            <textarea
                                value={resolutionNote}
                                onChange={(e) => setResolutionNote(e.target.value)}
                                rows={4}
                                placeholder="Describe decision and evidence checked..."
                                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm font-medium focus:outline-none focus:border-fuchsia-400"
                            />
                        </div>

                        <div className="mt-5 flex justify-end gap-2">
                            <button
                                onClick={closeResolveModal}
                                className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-bold text-slate-600 hover:bg-slate-50"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={resolveDispute}
                                disabled={resolvingId === selectedBooking._id}
                                className="px-4 py-2 rounded-xl bg-fuchsia-600 text-white text-sm font-bold hover:bg-fuchsia-500 disabled:opacity-60"
                            >
                                {resolvingId === selectedBooking._id ? 'Resolving...' : 'Resolve Dispute'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AllBookingsPage;
