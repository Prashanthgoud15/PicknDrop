import { useState } from 'react';
import { Link } from 'react-router-dom';
import { authAPI } from '../api/services';
import toast from 'react-hot-toast';

export default function ForgotPasswordPage() {
    const [email, setEmail] = useState('');
    const [loading, setLoading] = useState(false);
    const [sent, setSent] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!email.trim()) { toast.error('Please enter your email'); return; }
        setLoading(true);
        try {
            await authAPI.forgotPassword({ email });
            setSent(true);
        } catch (err) {
            toast.error(err?.response?.data?.message || 'Failed to send reset link. Please try again.');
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
                    {sent ? (
                        <div className="text-center">
                            <div className="text-5xl mb-4">📧</div>
                            <h2 className="text-xl font-black text-slate-900 mb-2">Check your email</h2>
                            <p className="text-sm text-slate-500 mb-6">
                                We sent a password reset link to <strong>{email}</strong>.<br />
                                It expires in 10 minutes.
                            </p>
                            <Link to="/login" className="block w-full py-3 text-center bg-yellow-400 hover:bg-yellow-300 text-slate-900 font-bold rounded-xl transition-all">
                                Back to Sign In
                            </Link>
                            <button
                                onClick={() => { setSent(false); }}
                                className="mt-3 text-xs text-gray-400 hover:text-gray-600 transition-colors"
                            >
                                Didn't receive it? Try again
                            </button>
                        </div>
                    ) : (
                        <>
                            <div className="mb-6">
                                <h2 className="text-xl font-black text-slate-900">Forgot your password?</h2>
                                <p className="text-sm text-slate-500 mt-1">
                                    Enter your registered email and we'll send you a reset link.
                                </p>
                            </div>
                            <form onSubmit={handleSubmit} className="space-y-4">
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">
                                        Email Address
                                    </label>
                                    <input
                                        type="email"
                                        required
                                        placeholder="you@example.com"
                                        value={email}
                                        onChange={e => setEmail(e.target.value)}
                                        className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm font-medium focus:outline-none focus:border-yellow-400 focus:ring-2 focus:ring-yellow-100"
                                    />
                                </div>
                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="w-full py-3 bg-yellow-400 hover:bg-yellow-300 text-slate-900 font-bold text-sm rounded-xl transition-all disabled:opacity-60"
                                >
                                    {loading ? '⏳ Sending...' : '📧 Send Reset Link'}
                                </button>
                            </form>
                            <p className="text-center text-xs text-gray-500 mt-4">
                                Remember your password?{' '}
                                <Link to="/login" className="text-yellow-600 font-bold hover:underline">Sign in</Link>
                            </p>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}
