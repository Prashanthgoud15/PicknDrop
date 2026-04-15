import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { adminAPI } from '../../../api/services';
import toast from 'react-hot-toast';

const STATUS_STYLE = {
    pending: { bg: 'bg-amber-100 text-amber-700', label: 'Pending Approval' },
    approved: { bg: 'bg-emerald-100 text-emerald-700', label: 'Approved' },
    rejected: { bg: 'bg-red-100 text-red-600', label: 'Rejected' },
};

const formatDate = (d) => d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

const VehicleApprovalsPage = () => {
    const [vehicles, setVehicles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('pending');
    const [actionLoading, setActionLoading] = useState(null);

    useEffect(() => {
        adminAPI.getVehicles()
            .then(res => setVehicles(res.data.data?.vehicles || res.data.data || []))
            .catch(() => toast.error('Failed to load vehicles'))
            .finally(() => setLoading(false));
    }, []);

    const approve = async (id) => {
        setActionLoading(id + '_approve');
        try {
            await adminAPI.approveVehicle(id, { isApproved: true });
            setVehicles(v => v.map(x => x._id === id ? { ...x, isApproved: true } : x));
            toast.success('Vehicle approved! 🎉');
        } catch { toast.error('Failed to approve'); }
        finally { setActionLoading(null); }
    };

    const reject = async (id) => {
        setActionLoading(id + '_reject');
        try {
            await adminAPI.approveVehicle(id, { isApproved: false });
            setVehicles(v => v.filter(x => x._id !== id));
            toast.success('Vehicle rejected and removed from queue.');
        } catch { toast.error('Failed to reject'); }
        finally { setActionLoading(null); }
    };

    const filtered = vehicles.filter(v => {
        if (filter === 'pending') return !v.isApproved;
        if (filter === 'approved') return v.isApproved;
        return true;
    });

    const pendingCount = vehicles.filter(v => !v.isApproved).length;

    if (loading) return (
        <div className="flex items-center justify-center py-32">
            <div className="w-10 h-10 border-4 border-yellow-400 border-t-transparent rounded-full animate-spin" />
        </div>
    );

    return (
        <div>
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h1 className="text-2xl font-black text-slate-900">Vehicle Approvals</h1>
                    <p className="text-sm text-slate-500 mt-0.5">
                        {pendingCount > 0
                            ? <span className="text-amber-600 font-bold">{pendingCount} vehicles awaiting approval</span>
                            : 'All vehicles reviewed'}
                    </p>
                </div>
            </div>

            {/* Filter tabs */}
            <div className="flex gap-2 mb-6">
                {[
                    { key: 'pending', label: `Pending (${pendingCount})` },
                    { key: 'approved', label: `Approved (${vehicles.filter(v => v.isApproved).length})` },
                    { key: 'all', label: `All (${vehicles.length})` },
                ].map(t => (
                    <button key={t.key} onClick={() => setFilter(t.key)}
                        className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${filter === t.key ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}>
                        {t.label}
                    </button>
                ))}
            </div>

            {filtered.length === 0 ? (
                <div className="text-center py-24 bg-white rounded-2xl border border-dashed border-slate-200">
                    <div className="text-5xl mb-4">✅</div>
                    <h3 className="font-bold text-slate-700">No vehicles here</h3>
                    <p className="text-sm text-slate-400 mt-1">All caught up!</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                    {filtered.map((v, i) => (
                        <motion.div key={v._id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
                            className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
                            {/* Image */}
                            <div className="relative h-44 bg-slate-100">
                                {v.images?.[0]
                                    ? <img src={v.images[0]} alt={v.vehicleName} className="w-full h-full object-cover" />
                                    : <div className="w-full h-full flex items-center justify-center text-5xl">🚗</div>}
                                <span className={`absolute top-3 left-3 text-xs font-bold px-2.5 py-1 rounded-full ${v.isApproved ? STATUS_STYLE.approved.bg : STATUS_STYLE.pending.bg}`}>
                                    {v.isApproved ? '✅ Approved' : '⏳ Pending'}
                                </span>
                                <span className="absolute top-3 right-3 text-xs font-bold px-2.5 py-1 rounded-full bg-black/50 text-white capitalize">{v.type}</span>
                            </div>

                            <div className="p-4">
                                <h3 className="font-bold text-slate-900">{v.brand} {v.vehicleName}</h3>
                                <p className="text-xs text-slate-500 mt-0.5 mb-3">
                                    {v.location?.city}, {v.location?.state} · {v.yearOfManufacture}
                                </p>

                                {/* Owner info */}
                                <div className="flex items-center gap-2 mb-4 p-3 bg-slate-50 rounded-xl">
                                    <div className="w-7 h-7 rounded-full bg-slate-200 flex items-center justify-center text-xs font-black text-slate-600 overflow-hidden">
                                        {v.ownerId?.profileImage
                                            ? <img src={v.ownerId.profileImage} alt="" className="w-full h-full object-cover" />
                                            : v.ownerId?.name?.[0]?.toUpperCase() || '?'}
                                    </div>
                                    <div>
                                        <p className="text-xs font-bold text-slate-700">{v.ownerId?.name || 'Unknown'}</p>
                                        <p className="text-[10px] text-slate-400">{formatDate(v.createdAt)}</p>
                                    </div>
                                    <span className="ml-auto text-sm font-black text-slate-900">₹{(v.pricePerHour || 0).toLocaleString()}/hr</span>
                                </div>

                                {!v.isApproved && (
                                    <div className="flex gap-2">
                                        <button onClick={() => approve(v._id)} disabled={actionLoading === v._id + '_approve' || actionLoading === v._id + '_reject'}
                                            className="flex-1 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-white font-bold text-sm rounded-xl transition-all shadow-sm disabled:opacity-60">
                                            {actionLoading === v._id + '_approve' ? '⏳ Approving...' : '✅ Approve'}
                                        </button>
                                        <button onClick={() => reject(v._id)} disabled={actionLoading === v._id + '_reject' || actionLoading === v._id + '_approve'}
                                            className="flex-1 py-2.5 bg-red-500 hover:bg-red-400 text-white font-bold text-sm rounded-xl transition-all shadow-sm disabled:opacity-60">
                                            {actionLoading === v._id + '_reject' ? '⏳ Rejecting...' : '❌ Reject'}
                                        </button>
                                    </div>
                                )}
                            </div>
                        </motion.div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default VehicleApprovalsPage;
