import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { adminAPI } from '../../../api/services';
import toast from 'react-hot-toast';

const Section = ({ title, icon, children }) => (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 mb-5">
        <h2 className="font-black text-slate-900 flex items-center gap-2 mb-5">
            <span className="text-xl">{icon}</span> {title}
        </h2>
        {children}
    </div>
);

const Field = ({ label, desc, children }) => (
    <div className="flex flex-col sm:flex-row sm:items-start gap-3 py-4 border-b border-slate-50 last:border-0">
        <div className="flex-1">
            <p className="text-sm font-bold text-slate-900">{label}</p>
            {desc && <p className="text-xs text-slate-400 mt-0.5">{desc}</p>}
        </div>
        <div className="sm:w-64">{children}</div>
    </div>
);

const PlatformSettingsPage = () => {
    const [commission, setCommission] = useState(10);
    const [saving, setSaving] = useState(false);

    // Booking policy state — persisted to localStorage
    const [cancellationWindow, setCancellationWindow] = useState(
        () => parseInt(localStorage.getItem('pnd_cancelWindow') || '24', 10)
    );
    const [maxDuration, setMaxDuration] = useState(
        () => parseInt(localStorage.getItem('pnd_maxDuration') || '30', 10)
    );
    const [autoApproval, setAutoApproval] = useState(
        () => localStorage.getItem('pnd_autoApproval') === 'true'
    );
    const [savingPolicy, setSavingPolicy] = useState(false);

    useEffect(() => {
        adminAPI.getPublicStats()
            .then((res) => {
                const commissionRate = res.data?.data?.commissionRate;
                if (Number.isFinite(commissionRate)) {
                    setCommission(Math.round(commissionRate * 100));
                }
            })
            .catch(() => { });
    }, []);

    const savePolicies = async () => {
        if (cancellationWindow < 1) { toast.error('Cancellation window must be at least 1 hour'); return; }
        if (maxDuration < 1) { toast.error('Max duration must be at least 1 day'); return; }
        setSavingPolicy(true);
        try {
            localStorage.setItem('pnd_cancelWindow', String(cancellationWindow));
            localStorage.setItem('pnd_maxDuration', String(maxDuration));
            localStorage.setItem('pnd_autoApproval', String(autoApproval));
            toast.success('Booking policies saved!');
        } finally { setSavingPolicy(false); }
    };

    // App info (static display)
    const appInfo = [
        { label: 'Version', value: 'v1.0.0' },
        { label: 'Environment', value: 'Production' },
        { label: 'DB', value: 'MongoDB Atlas' },
        { label: 'Storage', value: 'Cloudinary' },
        { label: 'Payments', value: 'Razorpay' },
        { label: 'Email', value: 'Gmail SMTP' },
    ];

    const saveCommission = async () => {
        if (!Number.isFinite(commission) || commission < 0 || commission > 50) { toast.error('Commission must be 0–50%'); return; }
        setSaving(true);
        try {
            await adminAPI.updateCommission({ commission });
            toast.success('Commission rate updated!');
        } catch (err) {
            toast.error(err?.response?.data?.message || 'Failed to save');
        } finally { setSaving(false); }
    };

    return (
        <div className="max-w-3xl">
            <div className="mb-6">
                <h1 className="text-2xl font-black text-slate-900">Platform Settings</h1>
                <p className="text-sm text-slate-500 mt-1">Manage commission, policies, and platform configuration.</p>
            </div>

            {/* Commission */}
            <Section title="Revenue & Commission" icon="💰">
                <Field label="Platform Commission Rate"
                    desc="Percentage deducted from each booking as platform fee (paid by renter).">
                    <div className="flex items-center gap-3">
                        <div className="relative flex-1">
                            <input type="number" min={0} max={50} step={0.5}
                                value={commission} onChange={e => setCommission(parseFloat(e.target.value))}
                                className="w-full px-4 py-3 pr-10 rounded-xl border border-slate-200 text-sm font-bold focus:outline-none focus:border-yellow-400 focus:ring-2 focus:ring-yellow-100" />
                            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-sm">%</span>
                        </div>
                        <button onClick={saveCommission} disabled={saving}
                            className="px-4 py-3 bg-emerald-500 hover:bg-emerald-400 text-white font-bold text-sm rounded-xl transition-all disabled:opacity-60 whitespace-nowrap">
                            {saving ? '...' : 'Save'}
                        </button>
                    </div>
                    <p className="text-xs text-slate-400 mt-2">
                        On a ₹1,000 booking → Platform earns ₹{(1000 * commission / 100).toFixed(0)} · Owner receives ₹{(1000 * (1 - commission / 100)).toFixed(0)}
                    </p>
                </Field>
            </Section>

            {/* Booking Policies */}
            <Section title="Booking Policies" icon="📋">
                <Field label="Cancellation Window" desc="Minimum hours before start time allowed for free cancellation.">
                    <div className="flex items-center gap-2">
                        <input value={cancellationWindow} onChange={e => setCancellationWindow(parseInt(e.target.value) || 1)} type="number" min={1}
                            className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm font-bold focus:outline-none focus:border-yellow-400" />
                        <span className="text-sm text-slate-500 font-medium whitespace-nowrap">hours</span>
                    </div>
                </Field>
                <Field label="Max Booking Duration" desc="Maximum days a single booking can span.">
                    <div className="flex items-center gap-2">
                        <input value={maxDuration} onChange={e => setMaxDuration(parseInt(e.target.value) || 1)} type="number" min={1}
                            className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm font-bold focus:outline-none focus:border-yellow-400" />
                        <span className="text-sm text-slate-500 font-medium whitespace-nowrap">days</span>
                    </div>
                </Field>
                <Field label="Auto-Approval for Renters" desc="Skip admin approval for vehicles from verified renters.">
                    <label className="flex items-center gap-3 cursor-pointer">
                        <div className="relative" onClick={() => setAutoApproval(v => !v)}>
                            <input type="checkbox" className="sr-only peer" checked={autoApproval} onChange={() => {}} />
                            <div className="w-11 h-6 bg-slate-200 peer-checked:bg-emerald-500 rounded-full transition-colors" />
                            <div className="absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-all peer-checked:translate-x-5" />
                        </div>
                        <span className="text-sm text-slate-500 font-medium">{autoApproval ? 'Enabled' : 'Disabled'}</span>
                    </label>
                </Field>
                <div className="pt-4 flex justify-end">
                    <button onClick={savePolicies} disabled={savingPolicy}
                        className="px-6 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-white font-bold text-sm rounded-xl transition-all disabled:opacity-60">
                        {savingPolicy ? 'Saving…' : '💾 Save Policies'}
                    </button>
                </div>
            </Section>

            {/* Platform Info */}
            <Section title="Platform Information" icon="⚙️">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {appInfo.map(({ label, value }) => (
                        <motion.div key={label} whileHover={{ scale: 1.02 }}
                            className="bg-slate-50 rounded-xl p-4 border border-slate-100">
                            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1">{label}</p>
                            <p className="text-sm font-black text-slate-900">{value}</p>
                        </motion.div>
                    ))}
                </div>
            </Section>

            {/* Danger Zone */}
            <Section title="Danger Zone" icon="⚠️">
                <div className="flex flex-col sm:flex-row gap-3">
                    <button onClick={() => toast('Coming soon — clear cache')}
                        className="flex-1 py-2.5 border-2 border-amber-200 text-amber-600 font-bold text-sm rounded-xl hover:bg-amber-50 transition-all">
                        🗑️ Clear Cache
                    </button>
                    <button onClick={() => toast('This would flush pending jobs')}
                        className="flex-1 py-2.5 border-2 border-red-200 text-red-500 font-bold text-sm rounded-xl hover:bg-red-50 transition-all">
                        🔄 Flush Job Queue
                    </button>
                </div>
            </Section>
        </div>
    );
};

export default PlatformSettingsPage;
