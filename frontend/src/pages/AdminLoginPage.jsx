import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function AdminLoginPage() {
    const { login, user } = useAuth();
    const navigate = useNavigate();
    const [form, setForm] = useState({ email: '', password: '' });
    const [loading, setLoading] = useState(false);
    const [showPw, setShowPw] = useState(false);
    const [attempts, setAttempts] = useState(0);
    const [locked, setLocked] = useState(false);

    // If already logged in as admin, redirect immediately
    if (user?.role === 'admin') {
        navigate('/admin', { replace: true });
        return null;
    }

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (locked) {
            toast.error('Too many failed attempts. Please try again in 5 minutes.');
            return;
        }

        if (!form.email || !form.password) {
            toast.error('Please enter email and password');
            return;
        }

        setLoading(true);
        try {
            const userData = await login({ email: form.email, password: form.password });

            // Strictly verify this user is actually an admin
            if (userData?.role !== 'admin') {
                // Log them back out immediately
                localStorage.removeItem('pnd_token');
                localStorage.removeItem('pnd_user');
                setAttempts(a => a + 1);
                if (attempts + 1 >= 3) {
                    setLocked(true);
                    setTimeout(() => setLocked(false), 5 * 60 * 1000);
                    toast.error('Account locked for 5 minutes after too many failed attempts.');
                } else {
                    toast.error('Access denied. Admin credentials only.');
                }
                return;
            }

            toast.success('Welcome, Admin 👑');
            navigate('/admin', { replace: true });
        } catch (err) {
            setAttempts(a => a + 1);
            if (attempts + 1 >= 3) {
                setLocked(true);
                setTimeout(() => setLocked(false), 5 * 60 * 1000);
                toast.error('Too many failed attempts. Locked for 5 minutes.');
            } else {
                const msg = err?.message || err?.data?.message || 'Invalid credentials.';
                toast.error(msg);
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gray-900 flex items-center justify-center px-4">
            {/* Background pattern */}
            <div
                className="absolute inset-0 opacity-5"
                style={{
                    backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)',
                    backgroundSize: '32px 32px',
                }}
            />

            <div className="relative w-full max-w-sm">
                {/* Shield icon */}
                <div className="flex justify-center mb-6">
                    <div className="w-16 h-16 bg-yellow-400 rounded-2xl flex items-center justify-center shadow-xl">
                        <svg width="32" height="32" fill="none" stroke="#111" strokeWidth="2.5" viewBox="0 0 24 24">
                            <path d="M12 3L4 7v5c0 5 4 9 8 10 4-1 8-5 8-10V7L12 3z" strokeLinejoin="round" />
                            <path d="M9 12l2 2 4-4" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                    </div>
                </div>

                <div className="text-center mb-8">
                    <h1 className="text-2xl font-black text-white">Admin Portal</h1>
                    <p className="text-gray-400 text-sm mt-1">Authorised personnel only</p>
                </div>

                {/* Lockout warning */}
                {locked && (
                    <div className="mb-4 p-4 bg-red-900/40 border border-red-700 rounded-xl text-red-300 text-sm text-center">
                        🔒 Access locked for 5 minutes after too many failed attempts.
                    </div>
                )}

                {/* Attempts warning */}
                {attempts > 0 && !locked && (
                    <div className="mb-4 p-3 bg-yellow-900/30 border border-yellow-600/40 rounded-xl text-yellow-300 text-xs text-center">
                        ⚠️ {3 - attempts} attempt{3 - attempts !== 1 ? 's' : ''} remaining before lockout
                    </div>
                )}

                <form onSubmit={handleSubmit} className="bg-gray-800 border border-gray-700 rounded-2xl p-6 shadow-2xl space-y-4">
                    <div>
                        <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">
                            Admin Email
                        </label>
                        <input
                            type="email"
                            required
                            autoComplete="username"
                            placeholder="admin@example.com"
                            value={form.email}
                            onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
                            disabled={locked}
                            className="w-full px-4 py-3 rounded-xl bg-gray-900 border border-gray-700 text-white placeholder-gray-500 text-sm font-medium focus:outline-none focus:border-yellow-400 focus:ring-2 focus:ring-yellow-400/20 transition-all disabled:opacity-50"
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">
                            Password
                        </label>
                        <div className="relative">
                            <input
                                type={showPw ? 'text' : 'password'}
                                required
                                autoComplete="current-password"
                                placeholder="••••••••••"
                                value={form.password}
                                onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
                                disabled={locked}
                                className="w-full px-4 py-3 pr-12 rounded-xl bg-gray-900 border border-gray-700 text-white placeholder-gray-500 text-sm font-medium focus:outline-none focus:border-yellow-400 focus:ring-2 focus:ring-yellow-400/20 transition-all disabled:opacity-50"
                            />
                            <button
                                type="button"
                                onClick={() => setShowPw(p => !p)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-200 transition-colors text-base"
                            >
                                {showPw ? '🙈' : '👁️'}
                            </button>
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={loading || locked}
                        className="w-full py-3 bg-yellow-400 hover:bg-yellow-300 text-gray-900 font-black rounded-xl transition-all shadow-lg shadow-yellow-400/20 disabled:opacity-50 disabled:cursor-not-allowed text-sm mt-2"
                    >
                        {loading ? '🔑 Verifying...' : '🔑 Access Admin Panel'}
                    </button>
                </form>

                <div className="text-center mt-6">
                    <Link to="/" className="text-gray-600 hover:text-gray-400 text-xs transition-colors">
                        ← Back to website
                    </Link>
                </div>

                <p className="text-center text-gray-700 text-[10px] mt-4">
                    This portal is monitored. Unauthorised access is a criminal offence.
                </p>
            </div>
        </div>
    );
}
