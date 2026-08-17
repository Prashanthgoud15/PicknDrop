import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';

const NAV = [
    { to: '/', label: 'Home', end: true },
    { to: '/vehicles', label: 'Browse', end: false },
    { to: '/how-it-works', label: 'How It Works', end: false },
    { to: '/about', label: 'About', end: false },
];

export default function Navbar() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [mobileOpen, setMobileOpen] = useState(false);
    const [scrolled, setScrolled] = useState(false);

    useEffect(() => {
        const handler = () => setScrolled(window.scrollY > 10);
        window.addEventListener('scroll', handler, { passive: true });
        return () => window.removeEventListener('scroll', handler);
    }, []);

    const dashboardPath = user?.role === 'admin' ? '/admin'
        : user?.role === 'renter' ? '/renter' : '/buyer';

    const handleLogout = () => { logout(); navigate('/'); };

    return (
        <header
            className={`fixed top-0 left-0 right-0 z-50 bg-white transition-shadow duration-200 ${scrolled ? 'shadow-md' : 'border-b border-gray-200'
                }`}
        >
            <div className="site-container">
                <div className="flex items-center justify-between h-16">

                    {/* Logo */}
                    <Link to="/" className="flex items-center gap-2 shrink-0">
                        <div className="w-8 h-8 bg-yellow-400 rounded-lg flex items-center justify-center">
                            <span className="text-gray-900 text-xs font-black">PD</span>
                        </div>
                        <span className="text-lg font-black text-gray-900 tracking-tight">
                            Pick<span className="text-yellow-500">n</span>Drop Rentals
                        </span>
                    </Link>

                    {/* Desktop Nav */}
                    <nav className="hidden md:flex items-center gap-1">
                        {NAV.map(({ to, label, end }) => (
                            <NavLink
                                key={to}
                                to={to}
                                end={end}
                                className={({ isActive }) =>
                                    `px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${isActive
                                        ? 'text-yellow-600 bg-yellow-50'
                                        : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                                    }`
                                }
                            >
                                {label}
                            </NavLink>
                        ))}
                    </nav>

                    {/* Auth Actions */}
                    <div className="hidden md:flex items-center gap-3">
                        {user ? (
                            <>
                                <Link to={dashboardPath} className="btn-ghost text-sm">
                                    Dashboard
                                </Link>
                                <button onClick={handleLogout} className="btn-secondary text-sm px-4 py-2">
                                    Sign Out
                                </button>
                            </>
                        ) : (
                            <>
                                <Link to="/login" className="btn-ghost text-sm">
                                    Log In
                                </Link>
                                <Link to="/register" className="btn-primary text-sm px-5 py-2">
                                    Sign Up Free
                                </Link>
                            </>
                        )}
                    </div>

                    {/* Mobile Toggle */}
                    <button
                        onClick={() => setMobileOpen(p => !p)}
                        className="md:hidden p-2 rounded-lg text-gray-600 hover:bg-gray-100 transition-colors"
                        aria-label="Toggle menu"
                    >
                        <div className="w-5 flex flex-col gap-1.5">
                            <span className={`block h-0.5 bg-current transition-all ${mobileOpen ? 'rotate-45 translate-y-2' : ''}`} />
                            <span className={`block h-0.5 bg-current transition-all ${mobileOpen ? 'opacity-0' : ''}`} />
                            <span className={`block h-0.5 bg-current transition-all ${mobileOpen ? '-rotate-45 -translate-y-2' : ''}`} />
                        </div>
                    </button>
                </div>
            </div>

            {/* Mobile Menu */}
            <AnimatePresence>
                {mobileOpen && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="md:hidden overflow-hidden border-t border-gray-100 bg-white"
                    >
                        <div className="site-container py-4 flex flex-col gap-1">
                            {NAV.map(({ to, label, end }) => (
                                <NavLink
                                    key={to}
                                    to={to}
                                    end={end}
                                    onClick={() => setMobileOpen(false)}
                                    className={({ isActive }) =>
                                        `px-4 py-2.5 rounded-lg text-sm font-semibold ${isActive ? 'text-yellow-600 bg-yellow-50' : 'text-gray-700 hover:bg-gray-100'
                                        }`
                                    }
                                >
                                    {label}
                                </NavLink>
                            ))}
                            <div className="pt-3 border-t border-gray-100 mt-2 flex flex-col gap-2">
                                {user ? (
                                    <>
                                        <Link to={dashboardPath} onClick={() => setMobileOpen(false)} className="btn-ghost justify-start">Dashboard</Link>
                                        <button onClick={() => { handleLogout(); setMobileOpen(false); }} className="btn-secondary">Sign Out</button>
                                    </>
                                ) : (
                                    <>
                                        <Link to="/login" onClick={() => setMobileOpen(false)} className="btn-secondary">Log In</Link>
                                        <Link to="/register" onClick={() => setMobileOpen(false)} className="btn-primary">Sign Up Free</Link>
                                    </>
                                )}
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </header>
    );
}
