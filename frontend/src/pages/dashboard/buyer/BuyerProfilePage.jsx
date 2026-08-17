import { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../../context/AuthContext';
import { authAPI } from '../../../api/services';
import toast from 'react-hot-toast';

const Section = ({ title, icon, children }) => (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 mb-5">
        <h2 className="font-black text-slate-900 flex items-center gap-2 mb-5 text-base">
            <span className="text-xl">{icon}</span> {title}
        </h2>
        {children}
    </div>
);

const BuyerProfilePage = () => {
    const { user, updateUser } = useAuth();
    const fileRef = useRef();

    const [form, setForm] = useState({ name: user?.name || '', phone: user?.phone || '' });
    const [saving, setSaving] = useState(false);
    const [photoUploading, setPhotoUploading] = useState(false);
    const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
    const [pwSaving, setPwSaving] = useState(false);
    const [showPw, setShowPw] = useState({ current: false, newPw: false, confirm: false });

    const handlePhotoChange = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (file.size > 5 * 1024 * 1024) { toast.error('Image must be under 5MB'); return; }
        setPhotoUploading(true);
        try {
            const fd = new FormData();
            fd.append('profileImage', file);
            const res = await authAPI.updateProfile(fd);
            const updated = res.data.data.user;
            updateUser(updated);
            toast.success('Profile photo updated! 📸');
        } catch { toast.error('Failed to upload photo'); }
        finally { setPhotoUploading(false); }
    };

    const handleSave = async (e) => {
        e.preventDefault();
        if (!form.name.trim()) { toast.error('Name is required'); return; }
        setSaving(true);
        try {
            const fd = new FormData();
            fd.append('name', form.name);
            if (form.phone) fd.append('phone', form.phone);
            const res = await authAPI.updateProfile(fd);
            const updated = res.data.data.user;
            updateUser(updated);
            toast.success('Profile saved!');
        } catch (err) {
            toast.error(err?.response?.data?.message || 'Failed to save');
        } finally { setSaving(false); }
    };

    const handlePasswordChange = async (e) => {
        e.preventDefault();
        if (!pwForm.currentPassword || !pwForm.newPassword) { toast.error('All password fields are required'); return; }
        if (pwForm.newPassword !== pwForm.confirmPassword) { toast.error('New passwords do not match'); return; }
        if (pwForm.newPassword.length < 8) { toast.error('Password must be at least 8 characters'); return; }
        if (!/\d/.test(pwForm.newPassword)) { toast.error('Password must contain at least one number'); return; }
        setPwSaving(true);
        try {
            await authAPI.changePassword({ currentPassword: pwForm.currentPassword, newPassword: pwForm.newPassword });
            toast.success('Password changed!');
            setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
        } catch (err) {
            toast.error(err?.response?.data?.message || 'Failed to change password');
        } finally { setPwSaving(false); }
    };

    const inputClass = "w-full px-4 py-3 rounded-xl border border-slate-200 text-sm font-medium focus:outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100 transition-all";
    const labelClass = "block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5";

    return (
        <div className="max-w-3xl">
            <div className="mb-6">
                <h1 className="text-2xl font-black text-slate-900">My Profile</h1>
                <p className="text-sm text-slate-500 mt-1">Manage your personal information and security settings.</p>
            </div>

            {/* KYC Status */}
            {user?.isVerified ? (
                <div className="mb-5 p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-3">
                    <span className="text-2xl">✅</span>
                    <div>
                        <p className="font-bold text-emerald-800 text-sm">Identity Verified</p>
                        <p className="text-xs text-emerald-600 mt-0.5">You can book any vehicle on the platform.</p>
                    </div>
                </div>
            ) : user?.isKYCSubmitted ? (
                <div className="mb-5 p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <span className="text-2xl">⏳</span>
                        <div>
                            <p className="font-bold text-amber-800 text-sm">KYC Under Review</p>
                            <p className="text-xs text-amber-700 mt-0.5">Admin is reviewing your documents — usually within 24 hours.</p>
                        </div>
                    </div>
                    <Link to="/buyer/kyc" className="shrink-0 px-3 py-1.5 bg-amber-100 hover:bg-amber-200 text-amber-800 font-bold text-xs rounded-lg transition-all">Re-upload</Link>
                </div>
            ) : (
                <div className="mb-5 p-4 bg-red-50 border border-red-200 rounded-2xl flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <span className="text-2xl">🔒</span>
                        <div>
                            <p className="font-bold text-red-800 text-sm">Identity Verification Required</p>
                            <p className="text-xs text-red-600 mt-0.5">Upload your driving license to book vehicles.</p>
                        </div>
                    </div>
                    <Link to="/buyer/kyc" className="shrink-0 px-3 py-1.5 bg-red-500 hover:bg-red-400 text-white font-bold text-xs rounded-lg transition-all">Verify Now →</Link>
                </div>
            )}

            {/* Photo section */}
            <Section title="Profile Photo" icon="📸">
                <div className="flex items-center gap-5">
                    <div className="relative flex-shrink-0">
                        <div className="w-20 h-20 rounded-2xl border-2 border-slate-200 overflow-hidden bg-slate-100 flex items-center justify-center">
                            {user?.profileImage
                                ? <img src={user.profileImage} alt="" className="w-full h-full object-cover" />
                                : <span className="text-3xl font-black text-slate-300">{user?.name?.[0]?.toUpperCase()}</span>}
                        </div>
                        {photoUploading && (
                            <div className="absolute inset-0 rounded-2xl bg-black/30 flex items-center justify-center">
                                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            </div>
                        )}
                    </div>
                    <div>
                        <button onClick={() => fileRef.current?.click()} disabled={photoUploading}
                            className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-white font-bold text-sm rounded-xl transition-all disabled:opacity-60 shadow-sm mb-2">
                            {photoUploading ? 'Uploading...' : 'Upload Photo'}
                        </button>
                        <p className="text-xs text-slate-400">JPG, PNG or WEBP · Max 5MB</p>
                        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handlePhotoChange} />
                    </div>
                </div>
            </Section>

            {/* Personal info */}
            <Section title="Personal Information" icon="👤">
                <form onSubmit={handleSave} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className={labelClass}>Full Name</label>
                            <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                                placeholder="Your full name" className={inputClass} />
                        </div>
                        <div>
                            <label className={labelClass}>Phone Number</label>
                            <input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
                                placeholder="+91 " className={inputClass} />
                        </div>
                    </div>
                    <div>
                        <label className={labelClass}>Email Address</label>
                        <input value={user?.email || ''} disabled
                            className="w-full px-4 py-3 rounded-xl border border-slate-100 bg-slate-50 text-sm font-medium text-slate-400 cursor-not-allowed" />
                        <p className="text-xs text-slate-400 mt-1">Email cannot be changed for security reasons.</p>
                    </div>
                    <div>
                        <label className={labelClass}>Account Type</label>
                        <div className="px-4 py-3 rounded-xl border border-slate-100 bg-slate-50 flex items-center gap-2">
                            <span className="text-lg">🛞</span>
                            <span className="text-sm font-bold text-slate-700 capitalize">{user?.role} Account</span>
                        </div>
                    </div>
                    <button type="submit" disabled={saving}
                        className="px-6 py-3 bg-emerald-500 hover:bg-emerald-400 text-white font-bold text-sm rounded-xl transition-all shadow-sm disabled:opacity-60">
                        {saving ? 'Saving...' : 'Save Changes'}
                    </button>
                </form>
            </Section>

            {/* Change password */}
            <Section title="Change Password" icon="🔒">
                <form onSubmit={handlePasswordChange} className="space-y-4">
                    {[
                        { key: 'current', label: 'Current Password', field: 'currentPassword' },
                        { key: 'newPw', label: 'New Password', field: 'newPassword' },
                        { key: 'confirm', label: 'Confirm New Password', field: 'confirmPassword' },
                    ].map(({ key, label, field }) => (
                        <div key={key}>
                            <label className={labelClass}>{label}</label>
                            <div className="relative">
                                <input
                                    type={showPw[key] ? 'text' : 'password'}
                                    value={pwForm[field]}
                                    onChange={e => setPwForm(f => ({ ...f, [field]: e.target.value }))}
                                    placeholder="••••••••"
                                    className={inputClass + ' pr-12'}
                                />
                                <button type="button" onClick={() => setShowPw(s => ({ ...s, [key]: !s[key] }))}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-lg">
                                    {showPw[key] ? '🙈' : '👁'}
                                </button>
                            </div>
                        </div>
                    ))}
                    <button type="submit" disabled={pwSaving}
                        className="px-6 py-3 bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm rounded-xl transition-all shadow-sm disabled:opacity-60">
                        {pwSaving ? 'Changing...' : 'Change Password'}
                    </button>
                </form>
            </Section>

            {/* Account info */}
            <Section title="Account Information" icon="ℹ️">
                <div className="grid grid-cols-2 gap-3">
                    {[
                        { label: 'Member Since', value: new Date(user?.createdAt).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }) },
                        { label: 'KYC Status', value: user?.isVerified ? '✅ Verified' : '⏳ Not Verified' },
                        { label: 'User ID', value: user?._id?.slice(-8)?.toUpperCase() || '—' },
                        { label: 'Account Status', value: user?.isSuspended ? '🚫 Suspended' : '🟢 Active' },
                    ].map(({ label, value }) => (
                        <div key={label} className="bg-slate-50 rounded-xl p-4 border border-slate-100">
                            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1">{label}</p>
                            <p className="text-sm font-bold text-slate-900">{value}</p>
                        </div>
                    ))}
                </div>
            </Section>
        </div>
    );
};

export default BuyerProfilePage;
