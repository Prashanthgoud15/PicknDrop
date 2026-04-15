import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../../context/AuthContext';
import { authAPI } from '../../../api/services';
import toast from 'react-hot-toast';

const FileDropzone = ({ label, icon, accept, file, onChange, required }) => {
    const ref = useRef();
    return (
        <div>
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-2">
                {label} {required && <span className="text-red-500 ml-0.5">*</span>}
            </p>
            <label
                onClick={() => ref.current?.click()}
                className={`flex flex-col items-center justify-center gap-2 border-2 border-dashed rounded-2xl p-6 cursor-pointer transition-all ${
                    file
                        ? 'border-emerald-400 bg-emerald-50'
                        : 'border-slate-200 bg-slate-50 hover:border-yellow-400 hover:bg-yellow-50'
                }`}
            >
                <span className="text-3xl">{file ? '✅' : icon}</span>
                {file ? (
                    <div className="text-center">
                        <p className="text-sm font-bold text-emerald-700">{file.name}</p>
                        <p className="text-xs text-slate-400">{(file.size / 1024).toFixed(0)} KB · Click to replace</p>
                    </div>
                ) : (
                    <div className="text-center">
                        <p className="text-sm font-bold text-slate-700">Click to upload {label}</p>
                        <p className="text-xs text-slate-400 mt-0.5">JPG, PNG or PDF · Max 5 MB</p>
                    </div>
                )}
                <input ref={ref} type="file" accept={accept} className="hidden" onChange={onChange} />
            </label>
        </div>
    );
};

const BuyerKYCPage = () => {
    const { user, updateUser } = useAuth();
    const navigate = useNavigate();
    const [license, setLicense] = useState(null);
    const [aadhaar, setAadhaar] = useState(null);
    const [loading, setLoading] = useState(false);

    const isSubmitted = user?.isKYCSubmitted;
    const isVerified = user?.isVerified;

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!license) { toast.error('Driving license is required to book vehicles'); return; }
        setLoading(true);
        try {
            const fd = new FormData();
            fd.append('license', license);
            if (aadhaar) fd.append('aadhaar', aadhaar);
            const res = await authAPI.uploadKYC(fd);
            const updated = res.data.data?.user;
            if (updated) updateUser(updated);
            toast.success('✅ KYC submitted! You can book once admin verifies (usually within 24 hrs).');
            setLicense(null);
            setAadhaar(null);
        } catch (err) {
            toast.error(err?.response?.data?.message || 'Upload failed');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-xl">
            <div className="mb-6">
                <h1 className="text-2xl font-black text-slate-900">Identity Verification</h1>
                <p className="text-sm text-slate-500 mt-1">
                    Verify your identity to book vehicles. Renters need this assurance before handing over their vehicle.
                </p>
            </div>

            {/* Why KYC banner */}
            <div className="mb-5 p-4 bg-yellow-50 border border-yellow-200 rounded-2xl flex items-start gap-3">
                <span className="text-2xl mt-0.5">🔒</span>
                <div>
                    <p className="font-bold text-yellow-900 text-sm">Why is this required?</p>
                    <ul className="text-xs text-yellow-800 mt-1 space-y-0.5 list-disc list-inside">
                        <li>A valid driving license is legally required to operate any rented vehicle in India</li>
                        <li>Protects renters handing over vehicles worth ₹50k – ₹20L</li>
                        <li>One-time process — verified once, book anytime</li>
                    </ul>
                </div>
            </div>

            {/* Status banner */}
            {isVerified ? (
                <div className="mb-6 p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-3">
                    <span className="text-2xl">✅</span>
                    <div>
                        <p className="font-bold text-emerald-800">Identity Verified</p>
                        <p className="text-xs text-emerald-600 mt-0.5">
                            You're fully verified. Browse and book any vehicle instantly.
                        </p>
                    </div>
                </div>
            ) : isSubmitted ? (
                <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-center gap-3">
                    <span className="text-2xl">⏳</span>
                    <div>
                        <p className="font-bold text-amber-800">Documents Under Review</p>
                        <p className="text-xs text-amber-700 mt-0.5">
                            Admin is reviewing your submission — usually within 24 hours. You can re-upload to replace documents.
                        </p>
                    </div>
                </div>
            ) : (
                <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-2xl flex items-center gap-3">
                    <span className="text-2xl">📄</span>
                    <div>
                        <p className="font-bold text-blue-800">Verification Required to Book</p>
                        <p className="text-xs text-blue-700 mt-0.5">Upload your documents below to unlock vehicle booking.</p>
                    </div>
                </div>
            )}

            <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-5">
                <FileDropzone
                    label="Driving License"
                    icon="🪪"
                    accept="image/*,.pdf"
                    file={license}
                    required
                    onChange={e => setLicense(e.target.files?.[0] || null)}
                />
                <FileDropzone
                    label="Aadhaar Card"
                    icon="🆔"
                    accept="image/*,.pdf"
                    file={aadhaar}
                    onChange={e => setAadhaar(e.target.files?.[0] || null)}
                />

                <p className="text-xs text-slate-400 flex items-center gap-1.5">
                    <span>🔐</span>
                    Documents are encrypted and stored securely. Only admin reviewers can view them.
                </p>

                <div className="pt-1 flex flex-col sm:flex-row gap-3">
                    <button
                        type="submit"
                        disabled={loading || !license}
                        className="flex-1 py-3.5 bg-yellow-400 hover:bg-yellow-300 text-slate-900 font-black text-sm rounded-xl transition-all shadow-sm shadow-yellow-200 disabled:opacity-50"
                    >
                        {loading ? '⏳ Uploading...' : isSubmitted ? '🔄 Re-submit Documents' : '📤 Submit for Verification'}
                    </button>
                    {isVerified && (
                        <button
                            type="button"
                            onClick={() => navigate('/vehicles')}
                            className="flex-1 py-3.5 bg-emerald-500 hover:bg-emerald-400 text-white font-black text-sm rounded-xl transition-all"
                        >
                            🚗 Browse Vehicles
                        </button>
                    )}
                </div>
            </form>
        </div>
    );
};

export default BuyerKYCPage;
