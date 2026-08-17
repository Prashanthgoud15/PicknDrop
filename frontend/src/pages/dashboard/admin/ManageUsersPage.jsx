import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { adminAPI } from '../../../api/services';
import toast from 'react-hot-toast';

const ROLE_STYLE = {
    buyer: { bg: 'bg-blue-100 text-blue-700', label: 'Buyer' },
    renter: { bg: 'bg-indigo-100 text-indigo-700', label: 'Owner' },
    admin: { bg: 'bg-purple-100 text-purple-700', label: 'Admin' },
};

const formatDate = (d) => d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

const KYCReviewModal = ({ user, onClose, onApprove, onReject, actionLoading }) => {
    if (!user) return null;

    const aadhaar = user.kycDocuments?.aadhaar;
    const license = user.kycDocuments?.license;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-slate-900/55" onClick={onClose} />
            <div className="relative w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100 flex items-start justify-between gap-4">
                    <div>
                        <h3 className="text-lg font-black text-slate-900">Review KYC Documents</h3>
                        <p className="text-xs text-slate-500 mt-1">Verify identity documents before approving.</p>
                    </div>
                    <button onClick={onClose} className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 text-sm font-bold">X</button>
                </div>

                <div className="p-6 space-y-6">
                    <div className="bg-slate-50 rounded-xl p-4 grid grid-cols-2 gap-4">
                        <div>
                            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Name</p>
                            <p className="text-sm font-bold text-slate-900 mt-1">{user.name}</p>
                        </div>
                        <div>
                            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Role</p>
                            <p className="text-sm font-bold text-slate-900 mt-1 capitalize">{user.role}</p>
                        </div>
                        <div>
                            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Email</p>
                            <p className="text-sm font-bold text-slate-900 mt-1">{user.email}</p>
                        </div>
                        <div>
                            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Phone</p>
                            <p className="text-sm font-bold text-slate-900 mt-1">{user.phone}</p>
                        </div>
                    </div>

                    <div className="space-y-4">
                        <div className="flex items-center justify-between p-4 border border-slate-200 rounded-xl">
                            <div>
                                <p className="text-sm font-bold text-slate-900">Aadhaar Card</p>
                                <p className="text-xs text-slate-500 mt-0.5">National Identity Document</p>
                            </div>
                            {aadhaar ? (
                                <a href={aadhaar} target="_blank" rel="noopener noreferrer" className="px-4 py-2 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-lg text-xs font-bold transition-colors">
                                    View Aadhaar
                                </a>
                            ) : (
                                <span className="text-xs font-bold text-slate-400">Not uploaded</span>
                            )}
                        </div>
                        <div className="flex items-center justify-between p-4 border border-slate-200 rounded-xl">
                            <div>
                                <p className="text-sm font-bold text-slate-900">Driving Licence</p>
                                <p className="text-xs text-slate-500 mt-0.5">Required for renters</p>
                            </div>
                            {license ? (
                                <a href={license} target="_blank" rel="noopener noreferrer" className="px-4 py-2 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-lg text-xs font-bold transition-colors">
                                    View Licence
                                </a>
                            ) : (
                                <span className="text-xs font-bold text-slate-400">Not uploaded</span>
                            )}
                        </div>
                    </div>

                    <div className="flex gap-3 pt-4 border-t border-slate-100">
                        <button
                            onClick={() => onReject(user._id)}
                            disabled={actionLoading}
                            className="flex-1 px-4 py-2.5 bg-red-50 text-red-700 hover:bg-red-100 rounded-xl text-sm font-bold transition-colors disabled:opacity-60"
                        >
                            {actionLoading === user._id + '_reject_kyc' ? 'Rejecting...' : 'Reject KYC'}
                        </button>
                        <button
                            onClick={() => onApprove(user._id)}
                            disabled={actionLoading}
                            className="flex-1 px-4 py-2.5 bg-emerald-500 text-white hover:bg-emerald-600 rounded-xl text-sm font-bold transition-colors disabled:opacity-60"
                        >
                            {actionLoading === user._id + '_kyc' ? 'Approving...' : 'Approve KYC'}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

const ManageUsersPage = () => {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [roleFilter, setRoleFilter] = useState('all');
    const [actionLoading, setActionLoading] = useState(null);
    const [reviewUser, setReviewUser] = useState(null);

    useEffect(() => {
        adminAPI.getUsers()
            .then(res => setUsers(res.data.data?.users || res.data.data || []))
            .catch(() => toast.error('Failed to load users'))
            .finally(() => setLoading(false));
    }, []);

    const toggleSuspend = async (userId, isSuspended) => {
        setActionLoading(userId + '_suspend');
        try {
            await adminAPI.suspendUser(userId);
            setUsers(u => u.map(x => x._id === userId ? { ...x, isSuspended: !isSuspended } : x));
            toast.success(isSuspended ? 'User reactivated' : 'User suspended');
        } catch { toast.error('Action failed'); }
        finally { setActionLoading(null); }
    };

    const verifyKYC = async (userId) => {
        setActionLoading(userId + '_kyc');
        try {
            await adminAPI.verifyKYC(userId);
            setUsers(u => u.map(x => x._id === userId ? { ...x, isVerified: true } : x));
            setReviewUser(null);
            toast.success('KYC verified!');
        } catch { toast.error('KYC verification failed'); }
        finally { setActionLoading(null); }
    };

    const rejectKYC = async (userId) => {
        setActionLoading(userId + '_reject_kyc');
        try {
            await adminAPI.rejectKYC(userId);
            setUsers(u => u.map(x => x._id === userId ? { ...x, isVerified: false, isKYCSubmitted: false, kycDocuments: { aadhaar: '', license: '' } } : x));
            setReviewUser(null);
            toast.success('KYC rejected!');
        } catch { toast.error('KYC rejection failed'); }
        finally { setActionLoading(null); }
    };

    const filtered = users.filter(u => {
        const q = search.toLowerCase();
        const matchSearch = !q || u.name?.toLowerCase().includes(q) || u.email?.toLowerCase().includes(q) || u.phone?.includes(q);
        const matchRole = roleFilter === 'all' || u.role === roleFilter;
        return matchSearch && matchRole;
    });

    if (loading) return (
        <div className="flex items-center justify-center py-32">
            <div className="w-10 h-10 border-4 border-yellow-400 border-t-transparent rounded-full animate-spin" />
        </div>
    );

    return (
        <div>
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h1 className="text-2xl font-black text-slate-900">Manage Users</h1>
                    <p className="text-sm text-slate-500 mt-0.5">{users.length} total users on the platform</p>
                </div>
            </div>

            {/* Filters */}
            <div className="flex flex-col sm:flex-row gap-3 mb-6">
                <input
                    value={search} onChange={e => setSearch(e.target.value)}
                    placeholder="🔍 Search by name, email or phone..."
                    className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-medium focus:outline-none focus:border-yellow-400"
                />
                <div className="flex gap-2">
                    {['all', 'buyer', 'renter', 'admin'].map(r => (
                        <button key={r} onClick={() => setRoleFilter(r)}
                            className={`px-3 py-2 rounded-xl text-xs font-bold capitalize transition-all ${roleFilter === r ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}>
                            {r}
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
                                <th className="text-left text-xs font-bold text-slate-400 uppercase tracking-wide px-5 py-3">User</th>
                                <th className="text-left text-xs font-bold text-slate-400 uppercase tracking-wide px-5 py-3">Role</th>
                                <th className="text-left text-xs font-bold text-slate-400 uppercase tracking-wide px-5 py-3">Joined</th>
                                <th className="text-left text-xs font-bold text-slate-400 uppercase tracking-wide px-5 py-3">KYC</th>
                                <th className="text-left text-xs font-bold text-slate-400 uppercase tracking-wide px-5 py-3">Status</th>
                                <th className="text-left text-xs font-bold text-slate-400 uppercase tracking-wide px-5 py-3">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                            {filtered.length === 0 ? (
                                <tr><td colSpan={6} className="text-center py-16 text-slate-400 font-medium">No users found</td></tr>
                            ) : filtered.map((user, i) => {
                                const role = ROLE_STYLE[user.role] || ROLE_STYLE.buyer;
                                return (
                                    <motion.tr key={user._id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.02 }}
                                        className="hover:bg-slate-50/50 transition-colors">
                                        <td className="px-5 py-3">
                                            <div className="flex items-center gap-3">
                                                <div className="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center font-black text-slate-500 text-sm overflow-hidden flex-shrink-0">
                                                    {user.profileImage
                                                        ? <img src={user.profileImage} alt="" className="w-full h-full object-cover" />
                                                        : user.name?.[0]?.toUpperCase()}
                                                </div>
                                                <div>
                                                    <p className="text-sm font-bold text-slate-900">{user.name}</p>
                                                    <p className="text-xs text-slate-400">{user.email}</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-5 py-3">
                                            <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${role.bg}`}>{role.label}</span>
                                        </td>
                                        <td className="px-5 py-3 text-xs text-slate-500">{formatDate(user.createdAt)}</td>
                                        <td className="px-5 py-3">
                                            {user.isVerified ? (
                                                <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">✅ Verified</span>
                                            ) : user.isKYCSubmitted ? (
                                                <button onClick={() => setReviewUser(user)}
                                                    className="text-xs font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full hover:bg-amber-100 transition-all">
                                                    ⏳ Pending Review
                                                </button>
                                            ) : (
                                                <span className="text-xs text-slate-400">— Not submitted</span>
                                            )}
                                        </td>
                                        <td className="px-5 py-3">
                                            <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${user.isSuspended ? 'bg-red-100 text-red-600' : 'bg-emerald-100 text-emerald-700'}`}>
                                                {user.isSuspended ? 'Suspended' : 'Active'}
                                            </span>
                                        </td>
                                        <td className="px-5 py-3">
                                            {user.role !== 'admin' && (
                                                <button onClick={() => toggleSuspend(user._id, user.isSuspended)}
                                                    disabled={actionLoading === user._id + '_suspend'}
                                                    className={`text-xs font-bold px-3 py-1.5 rounded-lg transition-all disabled:opacity-60 ${user.isSuspended
                                                        ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200'
                                                        : 'bg-red-100 text-red-600 hover:bg-red-200'}`}>
                                                    {actionLoading === user._id + '_suspend' ? '...' : user.isSuspended ? '✅ Reactivate' : '🚫 Suspend'}
                                                </button>
                                            )}
                                        </td>
                                    </motion.tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>

            {reviewUser && (
                <KYCReviewModal
                    user={reviewUser}
                    onClose={() => setReviewUser(null)}
                    onApprove={verifyKYC}
                    onReject={rejectKYC}
                    actionLoading={actionLoading}
                />
            )}
        </div>
    );
};

export default ManageUsersPage;
