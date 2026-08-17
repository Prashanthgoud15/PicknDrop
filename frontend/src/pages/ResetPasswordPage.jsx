import { useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { authAPI } from '../api/services';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const DASH = { buyer: '/buyer', renter: '/renter', admin: '/admin' };

export default function ResetPasswordPage() {
    const { token } = useParams();
    const navigate = useNavigate();
    const { updateUser } = useAuth();

    const [password, setPassword] = useState('');
    const [confirm, setConfirm] = useState('');
    const [showPw, setShowPw] = useState(false);
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (password !== confirm) { toast.error('Passwords do not match'); return; }
        if (password.length < 8) { toast.error('Password must be at least 8 characters'); return; }
        if (!/\d/.test(password)) { toast.error('Password must contain at least one number'); return; }

        setLoading(true);
        try {
            const res = await authAPI.resetPassword(token, { password });
            const { user: userData, token: jwtToken } = res.data.data || {};
            if (jwtToken) localStorage.setItem('pnd_token', jwtToken);
            if (userData) updateUser(userData);
            toast.success('🔑 Password reset! You are now signed in.');
            navigate(DASH[userData?.role] || '/');
        } catch (err) {
            toast.error(err?.response?.data?.message || 'Reset link is invalid or expired. Please request a new one.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4 py-12">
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

                <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-8">
                    <div className="mb-6">
                        <h2 className="text-xl font-black text-slate-900">Set a new password</h2>
                        <p className="text-sm text-slate-500 mt-1">
                            Your new password must be at least 8 characters and contain a number.
                        </p>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        {[
                            { label: 'New Password', value: password, onChange: setPassword, autoFocus: true },
                            { label: 'Confirm New Password', value: confirm, onChange: setConfirm },
                        ].map(({ label, value, onChange, autoFocus }) => (
                            <div key={label}>
                                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">
                                    {label}
                                </label>
                                <div className="relative">
                                    <input
                                        type={showPw ? 'text' : 'password'}
                                        required
                                        autoFocus={autoFocus}
                                        placeholder="••••••••"
                                        value={value}
                                        onChange={e => onChange(e.target.value)}
                                        className="w-full px-4 py-3 pr-12 rounded-xl border border-slate-200 text-sm font-medium focus:outline-none focus:border-yellow-400 focus:ring-2 focus:ring-yellow-100"
                                    />
                                    <button type="button" onClick={() => setShowPw(p => !p)}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-lg">
                                        {showPw ? '🙈' : '👁'}
                                    </button>
                                </div>
                            </div>
                        ))}

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full py-3 bg-yellow-400 hover:bg-yellow-300 text-slate-900 font-bold text-sm rounded-xl transition-all disabled:opacity-60"
                        >
                            {loading ? '⏳ Resetting...' : '🔑 Reset Password & Sign In'}
                        </button>
                    </form>

                    <p className="text-center text-xs text-gray-500 mt-4">
                        Link expired?{' '}
                        <Link to="/forgot-password" className="text-yellow-600 font-bold hover:underline">
                            Request a new one
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    );
}
