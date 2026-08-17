import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { adminAPI } from '../../../api/services';
import toast from 'react-hot-toast';

const formatDate = (d) => d
    ? new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    : '—';

const formatCurr = (n) => `₹${(n || 0).toLocaleString('en-IN')}`;

const PAYOUT_BADGES = {
    held: 'bg-amber-100 text-amber-700',
    released: 'bg-emerald-100 text-emerald-700',
    not_eligible: 'bg-slate-100 text-slate-600',
};

const buildTimeline = (booking) => {
    const items = [
        {
            label: 'Booking Created',
            at: booking?.createdAt,
            detail: `Booking ID: ${booking?._id?.slice(-8) || '—'}`,
        },
        {
            label: 'Scheduled Return',
            at: booking?.endDate,
            detail: 'Planned trip end date',
        },
    ];

    if (booking?.returnedAt) {
        items.push({
            label: 'Vehicle Returned',
            at: booking.returnedAt,
            detail: 'Marked by renter as returned/completed',
        });
    }

    if (booking?.payout?.releasedAt) {
        const releaserName = booking?.payout?.releasedBy?.name || 'Admin';
        items.push({
            label: 'Payout Released',
            at: booking.payout.releasedAt,
            detail: `${releaserName} released ${formatCurr(booking?.payout?.releasedAmount || booking?.baseAmount || 0)}`,
        });
    }

    return items.filter((x) => x.at).sort((a, b) => new Date(a.at) - new Date(b.at));
};

const AuditModal = ({ booking, onClose }) => {
    if (!booking) return null;

    const timeline = buildTimeline(booking);
    const payoutStatus = booking?.payout?.status || 'not_eligible';

    return (
        <div className="fixed inset-0 z-100 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-slate-900/55" onClick={onClose} />
            <div className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100 flex items-start justify-between gap-4">
                    <div>
                        <h3 className="text-lg font-black text-slate-900">Payout Audit Timeline</h3>
                        <p className="text-xs text-slate-500 mt-1">Booking #{booking?._id?.slice(-10)}</p>
                    </div>
                    <button onClick={onClose} className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 text-sm font-bold">X</button>
                </div>

                <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="bg-slate-50 rounded-xl p-3">
                            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Renter</p>
                            <p className="text-sm font-bold text-slate-900 mt-1">{booking?.renterId?.name || '—'}</p>
                            <p className="text-xs text-slate-500">{booking?.renterId?.email || '—'}</p>
                        </div>
                        <div className="bg-slate-50 rounded-xl p-3">
                            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Vehicle</p>
                            <p className="text-sm font-bold text-slate-900 mt-1">{booking?.vehicleId?.vehicleName || '—'}</p>
                            <p className="text-xs text-slate-500">Buyer: {booking?.userId?.name || '—'}</p>
                        </div>
                        <div className="bg-slate-50 rounded-xl p-3">
                            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Renter Share</p>
                            <p className="text-base font-black text-slate-900 mt-1">{formatCurr(booking?.baseAmount || 0)}</p>
                        </div>
                        <div className="bg-slate-50 rounded-xl p-3">
                            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Payout Status</p>
                            <span className={`inline-flex mt-1 text-xs font-bold px-2.5 py-1 rounded-full ${PAYOUT_BADGES[payoutStatus] || PAYOUT_BADGES.not_eligible}`}>
                                {payoutStatus}
                            </span>
                        </div>
                    </div>

                    {booking?.payout?.status === 'released' && (
                        <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-4">
                            <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">Release Details</p>
                            <p className="text-sm text-emerald-900 font-semibold mt-2">Amount: {formatCurr(booking?.payout?.releasedAmount || 0)}</p>
                            <p className="text-xs text-emerald-800 mt-1">Released by: {booking?.payout?.releasedBy?.name || 'Admin'}</p>
                            <p className="text-xs text-emerald-800 mt-1">Released at: {formatDate(booking?.payout?.releasedAt)}</p>
                            <p className="text-xs text-emerald-800 mt-1">Note: {booking?.payout?.releaseNote || '—'}</p>
                        </div>
                    )}

                    <div>
                        <h4 className="text-sm font-black text-slate-900 mb-3">Timeline</h4>
                        <div className="space-y-4">
                            {timeline.map((item, idx) => (
                                <div key={`${item.label}-${idx}`} className="flex gap-3">
                                    <div className="flex flex-col items-center pt-0.5">
                                        <div className="w-3 h-3 rounded-full bg-emerald-500" />
                                        {idx < timeline.length - 1 && <div className="w-0.5 h-10 bg-slate-200 mt-1" />}
                                    </div>
                                    <div className="pb-1">
                                        <p className="text-sm font-bold text-slate-900">{item.label}</p>
                                        <p className="text-xs text-slate-500 mt-0.5">{formatDate(item.at)}</p>
                                        <p className="text-xs text-slate-600 mt-1">{item.detail}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

const PayoutsPage = () => {
    const [rows, setRows] = useState([]);
    const [summary, setSummary] = useState({ totalHeldAmount: 0, totalReleasedAmount: 0 });
    const [selected, setSelected] = useState(new Set());
    const [loading, setLoading] = useState(true);
    const [releasing, setReleasing] = useState(false);
    const [search, setSearch] = useState('');
    const [status, setStatus] = useState('held');
    const [auditBooking, setAuditBooking] = useState(null);

    const loadPayouts = async () => {
        setLoading(true);
        try {
            const res = await adminAPI.getPayouts({ status });
            const payload = res.data.data || {};
            setRows(payload.payouts || []);
            setSummary(payload.summary || { totalHeldAmount: 0, totalReleasedAmount: 0 });
        } catch (err) {
            toast.error(err?.response?.data?.message || 'Failed to load payouts');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadPayouts();
    }, [status]);

    const filteredRows = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return rows;
        return rows.filter((b) => {
            return (
                b?._id?.toLowerCase().includes(q)
                || b?.renterId?.name?.toLowerCase().includes(q)
                || b?.renterId?.email?.toLowerCase().includes(q)
                || b?.vehicleId?.vehicleName?.toLowerCase().includes(q)
                || b?.userId?.name?.toLowerCase().includes(q)
            );
        });
    }, [rows, search]);

    const selectedRows = useMemo(
        () => filteredRows.filter((r) => selected.has(r._id)),
        [filteredRows, selected]
    );

    const selectedTotal = selectedRows.reduce((sum, r) => sum + (r.baseAmount || 0), 0);

    const toggleSelect = (id) => {
        setSelected((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    };

    const toggleSelectAllVisibleHeld = () => {
        const visibleHeldIds = filteredRows
            .filter((r) => (r?.payout?.status || 'not_eligible') === 'held')
            .map((r) => r._id);

        setSelected((prev) => {
            const next = new Set(prev);
            const allSelected = visibleHeldIds.length > 0 && visibleHeldIds.every((id) => next.has(id));
            if (allSelected) {
                visibleHeldIds.forEach((id) => next.delete(id));
            } else {
                visibleHeldIds.forEach((id) => next.add(id));
            }
            return next;
        });
    };

    const releaseOne = async (booking) => {
        const payoutStatus = booking?.payout?.status || 'not_eligible';
        if (payoutStatus === 'released') return;

        const amount = booking.baseAmount || 0;
        if (!window.confirm(`Release ${formatCurr(amount)} to ${booking.renterId?.name || 'renter'}?`)) return;

        setReleasing(true);
        try {
            await adminAPI.releasePayout(booking._id, {
                amount,
                note: 'Released from payouts panel',
            });
            setRows((prev) => prev.map((r) => (
                r._id === booking._id
                    ? {
                        ...r,
                        payout: {
                            ...(r.payout || {}),
                            status: 'released',
                            releasedAmount: amount,
                            releasedAt: new Date().toISOString(),
                        },
                    }
                    : r
            )));
            setSelected((prev) => {
                const next = new Set(prev);
                next.delete(booking._id);
                return next;
            });
            toast.success(`Payout released successfully. The renter's ${formatCurr(amount)} earnings have been approved for settlement.`);
        } catch (err) {
            toast.error(err?.response?.data?.message || 'Failed to release payout');
        } finally {
            setReleasing(false);
        }
    };

    const releaseSelected = async () => {
        const releasable = selectedRows.filter((r) => (r?.payout?.status || 'not_eligible') === 'held');
        if (releasable.length === 0) {
            toast.error('No held payouts selected');
            return;
        }

        if (!window.confirm(`Release ${formatCurr(selectedTotal)} for ${releasable.length} bookings?`)) return;

        setReleasing(true);
        try {
            await Promise.all(releasable.map((booking) => adminAPI.releasePayout(booking._id, {
                amount: booking.baseAmount || 0,
                note: 'Bulk release from payouts panel',
            })));

            const releasedIds = new Set(releasable.map((r) => r._id));
            setRows((prev) => prev.map((r) => (
                releasedIds.has(r._id)
                    ? {
                        ...r,
                        payout: {
                            ...(r.payout || {}),
                            status: 'released',
                            releasedAmount: r.baseAmount || 0,
                            releasedAt: new Date().toISOString(),
                        },
                    }
                    : r
            )));
            setSelected(new Set());
            toast.success(`Released ${releasable.length} payouts successfully. The earnings have been approved for settlement.`);
        } catch (err) {
            toast.error(err?.response?.data?.message || 'Bulk payout release failed');
        } finally {
            setReleasing(false);
        }
    };

    const exportCsv = () => {
        const headers = [
            'Booking ID',
            'Vehicle',
            'Buyer Name',
            'Renter Name',
            'Renter Email',
            'Base Amount',
            'Payout Status',
            'Released Amount',
            'Released At',
            'Completed At',
        ];

        const lines = filteredRows.map((r) => [
            r._id,
            `${r.vehicleId?.brand || ''} ${r.vehicleId?.vehicleName || ''}`.trim(),
            r.userId?.name || '',
            r.renterId?.name || '',
            r.renterId?.email || '',
            r.baseAmount || 0,
            r.payout?.status || 'not_eligible',
            r.payout?.releasedAmount || 0,
            r.payout?.releasedAt ? new Date(r.payout.releasedAt).toISOString() : '',
            r.updatedAt ? new Date(r.updatedAt).toISOString() : '',
        ]);

        const csv = [headers, ...lines]
            .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
            .join('\n');

        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `payouts-${status}-${new Date().toISOString().slice(0, 10)}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        toast.success('CSV exported');
    };

    return (
        <div>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                <div>
                    <h1 className="text-2xl font-black text-slate-900">Payouts</h1>
                    <p className="text-sm text-slate-500 mt-0.5">Manage renter settlement release and export payout records.</p>
                    <div className="mt-4 p-3 bg-blue-50 border border-blue-100 rounded-xl">
                        <p className="text-sm text-blue-800">
                            <strong>Note:</strong> Payouts are currently recorded and approved within PickNDrop. Actual bank settlement can be integrated in a future production version.
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <button
                        onClick={exportCsv}
                        className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-bold"
                    >
                        Export CSV
                    </button>
                    <button
                        onClick={releaseSelected}
                        disabled={releasing || selectedRows.length === 0}
                        className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-bold disabled:opacity-60"
                    >
                        {releasing ? 'Releasing...' : `Release Selected (${selectedRows.length})`}
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
                <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
                    <p className="text-xs font-bold uppercase tracking-widest text-slate-400">Held Amount</p>
                    <p className="text-2xl font-black text-amber-600 mt-1">{formatCurr(summary.totalHeldAmount)}</p>
                </div>
                <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
                    <p className="text-xs font-bold uppercase tracking-widest text-slate-400">Released Amount</p>
                    <p className="text-2xl font-black text-emerald-600 mt-1">{formatCurr(summary.totalReleasedAmount)}</p>
                </div>
                <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
                    <p className="text-xs font-bold uppercase tracking-widest text-slate-400">Selected Release</p>
                    <p className="text-2xl font-black text-slate-900 mt-1">{formatCurr(selectedTotal)}</p>
                </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 mb-6">
                <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search renter, buyer, booking, vehicle..."
                    className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-medium focus:outline-none focus:border-emerald-400"
                />
                <div className="flex gap-2">
                    {['held', 'released', 'all'].map((opt) => (
                        <button
                            key={opt}
                            onClick={() => {
                                setStatus(opt);
                                setSelected(new Set());
                            }}
                            className={`px-3 py-2 rounded-xl text-xs font-bold capitalize transition-all ${status === opt ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}
                        >
                            {opt}
                        </button>
                    ))}
                </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead>
                            <tr className="border-b border-slate-100">
                                <th className="px-5 py-3">
                                    <input
                                        type="checkbox"
                                        onChange={toggleSelectAllVisibleHeld}
                                        checked={
                                            filteredRows.filter((r) => (r?.payout?.status || 'not_eligible') === 'held').length > 0
                                            && filteredRows.filter((r) => (r?.payout?.status || 'not_eligible') === 'held').every((r) => selected.has(r._id))
                                        }
                                    />
                                </th>
                                {['Booking', 'Renter', 'Buyer', 'Vehicle', 'Renter Share', 'Status', 'Released At', 'Action'].map((h) => (
                                    <th key={h} className="text-left text-xs font-bold text-slate-400 uppercase tracking-wide px-5 py-3">{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                            {loading ? (
                                <tr>
                                    <td colSpan={9} className="text-center py-16 text-slate-400 font-medium">Loading payouts...</td>
                                </tr>
                            ) : filteredRows.length === 0 ? (
                                <tr>
                                    <td colSpan={9} className="text-center py-16 text-slate-400 font-medium">No payouts found</td>
                                </tr>
                            ) : filteredRows.map((b, i) => {
                                const payoutStatus = b?.payout?.status || 'not_eligible';
                                const canRelease = payoutStatus === 'held';
                                return (
                                    <motion.tr
                                        key={b._id}
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        transition={{ delay: i * 0.01 }}
                                        className="hover:bg-slate-50/50 transition-colors"
                                    >
                                        <td className="px-5 py-3">
                                            <input
                                                type="checkbox"
                                                checked={selected.has(b._id)}
                                                onChange={() => toggleSelect(b._id)}
                                                disabled={!canRelease}
                                            />
                                        </td>
                                        <td className="px-5 py-3">
                                            <p className="text-[11px] font-mono text-slate-500">{b._id?.slice(-10)}</p>
                                        </td>
                                        <td className="px-5 py-3">
                                            <p className="text-sm font-bold text-slate-900">{b.renterId?.name || '—'}</p>
                                            <p className="text-xs text-slate-400">{b.renterId?.email || '—'}</p>
                                        </td>
                                        <td className="px-5 py-3 text-sm text-slate-700">{b.userId?.name || '—'}</td>
                                        <td className="px-5 py-3 text-sm text-slate-700">{b.vehicleId?.vehicleName || '—'}</td>
                                        <td className="px-5 py-3 font-black text-slate-900">{formatCurr(b.baseAmount)}</td>
                                        <td className="px-5 py-3">
                                            <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${PAYOUT_BADGES[payoutStatus] || PAYOUT_BADGES.not_eligible}`}>
                                                {payoutStatus}
                                            </span>
                                        </td>
                                        <td className="px-5 py-3 text-xs text-slate-500">{formatDate(b.payout?.releasedAt)}</td>
                                        <td className="px-5 py-3">
                                            <div className="flex items-center gap-2">
                                                <button
                                                    onClick={() => setAuditBooking(b)}
                                                    className="text-xs font-bold px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 transition-all"
                                                >
                                                    Audit
                                                </button>
                                                {canRelease ? (
                                                    <button
                                                        onClick={() => releaseOne(b)}
                                                        disabled={releasing}
                                                        className="text-xs font-bold px-3 py-1.5 rounded-lg bg-emerald-100 text-emerald-700 hover:bg-emerald-200 transition-all disabled:opacity-60"
                                                    >
                                                        Release Payout
                                                    </button>
                                                ) : null}
                                            </div>
                                        </td>
                                    </motion.tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>

            {auditBooking && <AuditModal booking={auditBooking} onClose={() => setAuditBooking(null)} />}
        </div>
    );
};

export default PayoutsPage;
