import { useState, useRef } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { authAPI } from '../../../api/services';
import toast from 'react-hot-toast';

const Section = ({ title, icon, children }) => (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
        <h2 className="font-black text-slate-900 mb-5 flex items-center gap-2"><span>{icon}</span>{title}</h2>
        {children}
    </div>
);

const Field = ({ label, type = 'text', value, onChange, placeholder, disabled }) => (
    <div>
        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5">{label}</label>
        <input
            type={type} value={value} onChange={onChange} placeholder={placeholder} disabled={disabled}
            className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm font-medium focus:outline-none focus:border-yellow-400 focus:ring-2 focus:ring-yellow-100 disabled:bg-slate-50 disabled:text-slate-400 transition-all"
        />
    </div>
);

const ProfilePage = () => {
    const { user, updateUser } = useAuth();
    const fileRef = useRef();

    const [profile, setProfile] = useState({
        name: user?.name || '',
        phone: user?.phone || '',
    });
    const [passwords, setPasswords] = useState({ current: '', newPw: '', confirm: '' });
    const [savingProfile, setSavingProfile] = useState(false);
    const [savingPw, setSavingPw] = useState(false);
    const [uploadingPhoto, setUploadingPhoto] = useState(false);
    const [showPw, setShowPw] = useState(false);

    const handlePhotoChange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        if (file.size > 5 * 1024 * 1024) { toast.error('Image must be under 5MB'); return; }
        setUploadingPhoto(true);
        try {
            const fd = new FormData();
            fd.append('profileImage', file);
            const res = await authAPI.updateProfile(fd);
            const updated = res.data.data.user;
            localStorage.setItem('pnd_user', JSON.stringify(updated));
            updateUser(updated);
            toast.success('Profile photo updated!');
        } catch {
            toast.error('Failed to upload photo');
        } finally {
            setUploadingPhoto(false);
        }
    };

    const handleSaveProfile = async (e) => {
        e.preventDefault();
        if (!profile.name.trim()) { toast.error('Name is required'); return; }
        if (!/^[6-9]\d{9}$/.test(profile.phone)) { toast.error('Enter a valid Indian mobile number'); return; }
        setSavingProfile(true);
        try {
            const fd = new FormData();
            fd.append('name', profile.name);
            fd.append('phone', profile.phone);
            const res = await authAPI.updateProfile(fd);
            const updated = res.data.data.user;
            localStorage.setItem('pnd_user', JSON.stringify(updated));
            updateUser(updated);
            toast.success('Profile saved!');
        } catch (err) {
            toast.error(err?.response?.data?.message || 'Failed to save');
        } finally {
            setSavingProfile(false);
        }
    };

    const handleChangePassword = async (e) => {
        e.preventDefault();
        if (!passwords.current) { toast.error('Enter current password'); return; }
        if (passwords.newPw.length < 8) { toast.error('New password must be at least 8 characters'); return; }
        if (!/\d/.test(passwords.newPw)) { toast.error('New password must contain a number'); return; }
        if (passwords.newPw !== passwords.confirm) { toast.error('Passwords do not match'); return; }
        setSavingPw(true);
        try {
            await authAPI.changePassword({ currentPassword: passwords.current, newPassword: passwords.newPw });
            toast.success('Password changed successfully!');
            setPasswords({ current: '', newPw: '', confirm: '' });
        } catch (err) {
            toast.error(err?.response?.data?.message || 'Failed to change password');
        } finally {
            setSavingPw(false);
        }
    };

    const initials = user?.name?.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2) || '?';

    return (
        <div className="max-w-2xl mx-auto space-y-6">
            <div className="mb-2">
                <h1 className="text-2xl font-black text-slate-900">Profile</h1>
                <p className="text-sm text-slate-500 mt-0.5">Manage your account details</p>
            </div>

            {/* Avatar */}
            <Section title="Profile Photo" icon="🖼️">
                <div className="flex items-center gap-5">
                    <div className="relative flex-shrink-0">
                        <div className="w-20 h-20 rounded-2xl bg-yellow-100 border-2 border-yellow-200 overflow-hidden flex items-center justify-center">
                            {user?.profileImage ? (
                                <img src={user.profileImage} alt="" className="w-full h-full object-cover" />
                            ) : (
                                <span className="text-2xl font-black text-yellow-600">{initials}</span>
                            )}
                        </div>
                        {uploadingPhoto && (
                            <div className="absolute inset-0 bg-white/70 rounded-2xl flex items-center justify-center">
                                <div className="w-6 h-6 border-2 border-yellow-400 border-t-transparent rounded-full animate-spin" />
                            </div>
                        )}
                    </div>
                    <div>
                        <p className="font-bold text-slate-900">{user?.name}</p>
                        <p className="text-xs text-slate-500 mb-3">{user?.email} · <span className="capitalize font-bold text-yellow-600">{user?.role}</span></p>
                        <button onClick={() => fileRef.current?.click()}
                            className="px-4 py-2 text-xs font-bold rounded-xl border border-slate-200 text-slate-700 hover:border-yellow-400 hover:text-yellow-600 transition-all">
                            📷 Change Photo
                        </button>
                        <input ref={fileRef} type="file" accept="image/*" onChange={handlePhotoChange} className="hidden" />
                    </div>
                </div>
            </Section>

            {/* Personal Info */}
            <Section title="Personal Information" icon="👤">
                <form onSubmit={handleSaveProfile} className="space-y-4">
                    <Field label="Full Name" value={profile.name} onChange={e => setProfile(p => ({ ...p, name: e.target.value }))} placeholder="Your full name" />
                    <Field label="Email Address" value={user?.email || ''} disabled />
                    <Field label="Mobile Number" value={profile.phone} onChange={e => setProfile(p => ({ ...p, phone: e.target.value }))} placeholder="10-digit mobile number" />
                    <div className="p-3 bg-amber-50 rounded-xl border border-amber-100">
                        <p className="text-xs text-amber-700">📧 Email cannot be changed. Contact support if needed.</p>
                    </div>
                    <button type="submit" disabled={savingProfile}
                        className="w-full py-3 bg-yellow-400 hover:bg-yellow-300 text-slate-900 font-bold rounded-xl transition-all disabled:opacity-60 text-sm">
                        {savingProfile ? '⏳ Saving...' : '💾 Save Changes'}
                    </button>
                </form>
            </Section>

            {/* Change Password */}
            <Section title="Change Password" icon="🔐">
                <form onSubmit={handleChangePassword} className="space-y-4">
                    <Field label="Current Password" type={showPw ? 'text' : 'password'} value={passwords.current}
                        onChange={e => setPasswords(p => ({ ...p, current: e.target.value }))} placeholder="Your current password" />
                    <Field label="New Password" type={showPw ? 'text' : 'password'} value={passwords.newPw}
                        onChange={e => setPasswords(p => ({ ...p, newPw: e.target.value }))} placeholder="Min 8 chars, include a number" />
                    <Field label="Confirm New Password" type={showPw ? 'text' : 'password'} value={passwords.confirm}
                        onChange={e => setPasswords(p => ({ ...p, confirm: e.target.value }))} placeholder="Repeat new password" />

                    <label className="flex items-center gap-2 text-xs text-slate-500 cursor-pointer select-none">
                        <input type="checkbox" checked={showPw} onChange={e => setShowPw(e.target.checked)} className="rounded" />
                        Show passwords
                    </label>

                    <button type="submit" disabled={savingPw}
                        className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl transition-all disabled:opacity-60 text-sm">
                        {savingPw ? '⏳ Changing...' : '🔑 Change Password'}
                    </button>
                </form>
            </Section>

            {/* Account Info */}
            <Section title="Account Info" icon="ℹ️">
                <div className="space-y-3 text-sm">
                    <div className="flex justify-between py-2 border-b border-slate-100">
                        <span className="text-slate-500">Member since</span>
                        <span className="font-bold text-slate-900">{user?.createdAt ? new Date(user.createdAt).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }) : '—'}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-slate-100">
                        <span className="text-slate-500">Account type</span>
                        <span className="font-bold text-slate-900 capitalize">{user?.role}</span>
                    </div>
                    <div className="flex justify-between py-2">
                        <span className="text-slate-500">KYC Status</span>
                        <span className={`font-bold text-xs px-2.5 py-1 rounded-full ${user?.isKYCVerified ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                            {user?.isKYCVerified ? '✅ Verified' : '⏳ Pending'}
                        </span>
                    </div>
                </div>
            </Section>
        </div>
    );
};

export default ProfilePage;
