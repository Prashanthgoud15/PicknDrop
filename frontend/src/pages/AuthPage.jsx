import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

// Only buyer and renter can self-register. Admin uses a separate secure portal.
const REGISTER_ROLES = [
    { key: 'buyer', icon: '🛞', label: 'Renter', desc: 'Browse & book vehicles' },
    { key: 'renter', icon: '🏢', label: 'Owner', desc: 'List your vehicle & earn' },
];

const DASH = { buyer: '/buyer', renter: '/renter', admin: '/admin' };

const Field = ({ label, type = 'text', placeholder, value, onChange, required, children, hint }) => (
    <div>
        <label className="form-label">{label}</label>
        <div className="relative">
            <input
                type={type}
                required={required}
                placeholder={placeholder}
                value={value}
                onChange={onChange}
                className="form-input"
                style={children ? { paddingRight: '2.5rem' } : {}}
            />
            {children && (
                <div className="absolute right-3 top-1/2 -translate-y-1/2">{children}</div>
            )}
        </div>
        {hint && <p className="text-xs text-gray-400 mt-1">{hint}</p>}
    </div>
);

export default function AuthPage() {
    const [params] = useSearchParams();
    const location = useLocation();
    const navigate = useNavigate();
    const { login, register } = useAuth();

    const initialTab = params.get('tab') || (location.pathname.includes('register') ? 'register' : 'login');
    const [tab, setTab] = useState(initialTab);
    const [role, setRole] = useState(params.get('role') || 'buyer');
    const [loading, setLoading] = useState(false);
    const [showPw, setShowPw] = useState(false);

    const [loginF, setLoginF] = useState({ email: '', password: '' });
    const [regF, setRegF] = useState({ name: '', email: '', phone: '', password: '', confirm: '' });

    useEffect(() => {
        const r = params.get('role');
        if (r) setRole(r);
    }, [params]);

    useEffect(() => {
        const t = params.get('tab') || (location.pathname.includes('register') ? 'register' : 'login');
        setTab(t);
    }, [location.pathname, params]);

    /* ── LOGIN ── */
    const handleLogin = async e => {
        e.preventDefault();
        if (!loginF.email || !loginF.password) return toast.error('Please fill in all fields');
        setLoading(true);
        try {
            // Pass as OBJECT — authAPI.login({ email, password })
            const userData = await login({ email: loginF.email, password: loginF.password });
            const userRole = userData?.role || 'buyer';
            toast.success('Welcome back! 👋');
            navigate(DASH[userRole] || '/');
        } catch (err) {
            const msg = err?.message || err?.data?.message || 'Login failed. Check your credentials.';
            toast.error(msg);
        } finally {
            setLoading(false);
        }
    };

    /* ── REGISTER ── */
    const handleRegister = async e => {
        e.preventDefault();
        if (regF.password !== regF.confirm) return toast.error('Passwords do not match');
        // Match backend: min 8 chars + at least 1 number
        if (regF.password.length < 8) return toast.error('Password must be at least 8 characters');
        if (!/\d/.test(regF.password)) return toast.error('Password must contain at least one number');
        // Indian phone validation (10 digit, starts with 6-9)
        if (!/^[6-9]\d{9}$/.test(regF.phone)) return toast.error('Enter a valid 10-digit Indian mobile number');

        setLoading(true);
        try {
            // Pass as OBJECT with role
            const userData = await register({
                name: regF.name,
                email: regF.email,
                phone: regF.phone,
                password: regF.password,
                role,
            });
            const userRole = userData?.role || role;
            toast.success('Account created! Welcome 🎉');
            navigate(DASH[userRole] || '/');
        } catch (err) {
            const msg = err?.message || err?.data?.message || 'Registration failed. Please try again.';
            toast.error(msg);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 pt-16 flex items-center justify-center px-4 py-12">
            <div className="w-full max-w-md">

                {/* Logo */}
                <div className="text-center mb-6">
                    <Link to="/" className="inline-flex items-center gap-2">
                        <div className="w-9 h-9 bg-yellow-400 rounded-xl flex items-center justify-center">
                            <span className="text-gray-900 text-xs font-black">PD</span>
                        </div>
                        <span className="text-xl font-black text-gray-900">
                            Pick<span className="text-yellow-500">n</span>Drop
                        </span>
                    </Link>
                </div>

                {/* Card */}
                <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">

                    {/* Tabs */}
                    <div className="grid grid-cols-2 border-b border-gray-200">
                        {[['login', 'Sign In'], ['register', 'Create Account']].map(([t, label]) => (
                            <button
                                key={t}
                                onClick={() => setTab(t)}
                                className={`py-4 text-sm font-bold transition-colors ${tab === t
                                    ? 'text-gray-900 border-b-2 border-yellow-400 bg-yellow-50'
                                    : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                                    }`}
                            >
                                {label}
                            </button>
                        ))}
                    </div>

                    <div className="p-6">

                        {/* ─ LOGIN ─ */}
                        {tab === 'login' && (
                            <form onSubmit={handleLogin} className="space-y-4">
                                <Field
                                    label="Email address"
                                    type="email"
                                    placeholder="you@example.com"
                                    value={loginF.email}
                                    onChange={e => setLoginF(p => ({ ...p, email: e.target.value }))}
                                    required
                                />
                                <Field
                                    label="Password"
                                    type={showPw ? 'text' : 'password'}
                                    placeholder="Your password"
                                    value={loginF.password}
                                    onChange={e => setLoginF(p => ({ ...p, password: e.target.value }))}
                                    required
                                >
                                    <button
                                        type="button"
                                        onClick={() => setShowPw(p => !p)}
                                        className="text-gray-400 hover:text-gray-700 transition-colors text-sm"
                                    >
                                        {showPw ? '🙈' : '👁️'}
                                    </button>
                                </Field>
                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="btn-primary w-full py-3 text-base"
                                    style={{ width: '100%', display: 'flex', justifyContent: 'center' }}
                                >
                                    {loading ? 'Signing in...' : 'Sign In'}
                                </button>
                                <div className="flex items-center justify-between">
                                    <p className="text-xs text-gray-500">
                                        No account?{' '}
                                        <button type="button" onClick={() => setTab('register')}
                                            className="text-yellow-600 font-bold hover:underline">
                                            Create one free
                                        </button>
                                    </p>
                                    <Link to="/forgot-password" className="text-xs text-gray-400 hover:text-yellow-600 transition-colors font-medium">
                                        Forgot password?
                                    </Link>
                                </div>
                            </form>
                        )}

                        {/* ─ REGISTER ─ */}
                        {tab === 'register' && (
                            <form onSubmit={handleRegister} className="space-y-4">
                                {/* Role Picker */}
                                <div>
                                    <p className="form-label">I want to</p>
                                    <div className="grid grid-cols-2 gap-2">
                                        {REGISTER_ROLES.map(r => (
                                            <button
                                                key={r.key}
                                                type="button"
                                                onClick={() => setRole(r.key)}
                                                className={`flex flex-col items-center p-3 rounded-xl border-2 text-center transition-all ${role === r.key
                                                    ? 'border-yellow-400 bg-yellow-50'
                                                    : 'border-gray-200 hover:border-gray-300'
                                                    }`}
                                            >
                                                <span className="text-2xl mb-1">{r.icon}</span>
                                                <span className="text-xs font-bold text-gray-900">{r.label}</span>
                                                <span className="text-[10px] text-gray-500 mt-0.5 leading-tight">{r.desc}</span>
                                            </button>
                                        ))}
                                    </div>
                                    {/* Admin redirect — separate secure portal */}
                                    <Link
                                        to="/admin-login"
                                        className="flex items-center justify-center gap-1.5 mt-2 text-[11px] text-gray-400 hover:text-gray-600 transition-colors"
                                    >
                                        🔒 Admin access →
                                    </Link>
                                </div>

                                <Field
                                    label="Full Name"
                                    placeholder="e.g. Rahul Sharma"
                                    value={regF.name}
                                    onChange={e => setRegF(p => ({ ...p, name: e.target.value }))}
                                    required
                                />
                                <Field
                                    label="Email address"
                                    type="email"
                                    placeholder="you@example.com"
                                    value={regF.email}
                                    onChange={e => setRegF(p => ({ ...p, email: e.target.value }))}
                                    required
                                />
                                <Field
                                    label="Mobile Number"
                                    type="tel"
                                    placeholder="9876543210"
                                    value={regF.phone}
                                    onChange={e => setRegF(p => ({ ...p, phone: e.target.value }))}
                                    required
                                    hint="10-digit Indian mobile number"
                                />
                                <Field
                                    label="Password"
                                    type={showPw ? 'text' : 'password'}
                                    placeholder="Min 8 chars, include a number"
                                    value={regF.password}
                                    onChange={e => setRegF(p => ({ ...p, password: e.target.value }))}
                                    required
                                    hint="At least 8 characters with one number (e.g. Pass1234)"
                                >
                                    <button
                                        type="button"
                                        onClick={() => setShowPw(p => !p)}
                                        className="text-gray-400 hover:text-gray-700 transition-colors text-sm"
                                    >
                                        {showPw ? '🙈' : '👁️'}
                                    </button>
                                </Field>
                                <Field
                                    label="Confirm Password"
                                    type="password"
                                    placeholder="Repeat your password"
                                    value={regF.confirm}
                                    onChange={e => setRegF(p => ({ ...p, confirm: e.target.value }))}
                                    required
                                />
                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="btn-primary w-full py-3 text-base"
                                    style={{ width: '100%', display: 'flex', justifyContent: 'center' }}
                                >
                                    {loading ? 'Creating Account...' : 'Create Account'}
                                </button>
                                <p className="text-center text-xs text-gray-500">
                                    Already have an account?{' '}
                                    <button
                                        type="button"
                                        onClick={() => setTab('login')}
                                        className="text-yellow-600 font-bold hover:underline"
                                    >
                                        Sign in
                                    </button>
                                </p>
                            </form>
                        )}
                    </div>
                </div>

                <p className="text-center text-xs text-gray-400 mt-4">
                    🔒 Secured & encrypted · Trusted by 50,000+ users
                </p>
            </div>
        </div>
    );
}
