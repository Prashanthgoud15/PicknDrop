import { NavLink, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import Button from './ui/Button';

const BUYER_LINKS = [
    { path: '/buyer', label: 'Dashboard', icon: '🏠', end: true },
    { path: '/buyer/vehicles', label: 'Browse', icon: '🚗', end: false },
    { path: '/buyer/bookings', label: 'My Bookings', icon: '📋', end: false },
    { path: '/buyer/wishlist', label: 'Wishlist', icon: '❤️', end: false },
    { path: '/buyer/kyc', label: 'KYC Verify', icon: '🪪', end: false },
    { path: '/buyer/profile', label: 'Profile', icon: '👤', end: false },
];
const RENTER_LINKS = [
    { path: '/renter', label: 'Dashboard', icon: '🏠', end: true },
    { path: '/renter/vehicles', label: 'My Vehicles', icon: '🚗', end: false },
    { path: '/renter/add-vehicle', label: 'Add Vehicle', icon: '➕', end: false },
    { path: '/renter/bookings', label: 'Requests', icon: '📋', end: false },
    { path: '/renter/earnings', label: 'Earnings', icon: '💰', end: false },
    { path: '/renter/reviews', label: 'Reviews', icon: '⭐', end: false },
    { path: '/renter/kyc', label: 'KYC Docs', icon: '📝', end: false },
    { path: '/renter/profile', label: 'Profile', icon: '👤', end: false },
];
const ADMIN_LINKS = [
    { path: '/admin', label: 'Dashboard', icon: '📊', end: true },
    { path: '/admin/users', label: 'Manage Users', icon: '👥', end: false },
    { path: '/admin/vehicles', label: 'Approvals', icon: '🚗', end: false },
    { path: '/admin/bookings', label: 'All Bookings', icon: '📋', end: false },
    { path: '/admin/payments', label: 'Payments', icon: '💳', end: false },
    { path: '/admin/payouts', label: 'Payouts', icon: '💸', end: false },
    { path: '/admin/settings', label: 'Settings', icon: '⚙️', end: false },
];
const LINKS_MAP = { buyer: BUYER_LINKS, renter: RENTER_LINKS, admin: ADMIN_LINKS };

const Sidebar = ({ onClose }) => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const links = LINKS_MAP[user?.role] || BUYER_LINKS;

    const handleLogout = async () => {
        await logout();
        navigate('/');
        onClose?.();
    };

    return (
        <aside className="h-full flex flex-col bg-white border-r border-slate-100">
            {/* Brand */}
            <div className="flex items-center gap-2.5 px-7 py-8">
                <div className="w-9 h-9 rounded-lg bg-emerald-500 flex items-center justify-center shadow-lg shadow-emerald-500/10 shrink-0">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M5 17H3a2 2 0 01-2-2V5a2 2 0 012-2h11a2 2 0 012 2v3" />
                        <rect x="9" y="11" width="14" height="10" rx="2" />
                    </svg>
                </div>
                <span className="font-bold text-slate-900 text-xl tracking-tight">
                    Pick<span className="text-emerald-500">nd</span>Drop
                </span>
            </div>

            {/* Profile Info */}
            <div className="px-5 mb-6">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-white border border-slate-200 flex items-center justify-center shrink-0 overflow-hidden shadow-sm">
                        {user?.profileImage
                            ? <img src={user.profileImage} alt="" className="w-full h-full object-cover" />
                            : <span className="text-slate-400 font-bold text-sm uppercase">{user?.name?.[0]}</span>
                        }
                    </div>
                    <div className="min-w-0">
                        <p className="text-slate-900 text-sm font-bold truncate leading-none mb-1">{user?.name}</p>
                        <p className="text-emerald-500 text-[10px] font-bold uppercase tracking-widest">{user?.role}</p>
                    </div>
                </div>
            </div>

            {/* Nav Links */}
            <nav className="flex-1 px-4 space-y-1">
                {links.map(({ path, label, icon, end }) => (
                    <NavLink
                        key={path}
                        to={path}
                        end={end}
                        onClick={onClose}
                        className={({ isActive }) => `
                            flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-semibold transition-all duration-200
                            ${isActive
                                ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/20'
                                : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'}
                        `}
                    >
                        <span className="text-xl">{icon}</span>
                        <span>{label}</span>
                    </NavLink>
                ))}
            </nav>

            {/* Footer */}
            <div className="p-4 border-t border-slate-50">
                <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-semibold text-slate-500 hover:bg-red-50 hover:text-red-600 transition-colors"
                >
                    <span className="text-xl">🚪</span>
                    <span>Sign Out</span>
                </button>
            </div>
        </aside>
    );
};

export default Sidebar;
