import { useState, useRef } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { authAPI } from '../../../api/services';
import toast from 'react-hot-toast';

const FileDropzone = ({ label, icon, accept, file, onChange }) => {
    const ref = useRef();
    return (
        <div>
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-2">{label}</p>
            <label
                onClick={() => ref.current?.click()}
                className={`flex flex-col items-center justify-center gap-2 border-2 border-dashed rounded-2xl p-6 cursor-pointer transition-all ${file ? 'border-emerald-400 bg-emerald-50' : 'border-slate-200 bg-slate-50 hover:border-yellow-400 hover:bg-yellow-50'}`}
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
                        <p className="text-xs text-slate-400 mt-0.5">JPG, PNG or PDF · Max 5MB</p>
                    </div>
                )}
                <input ref={ref} type="file" accept={accept} className="hidden" onChange={onChange} />
            </label>
        </div>
    );
};

const KYCUploadPage = () => {
    const { user, updateUser } = useAuth();
    const [license, setLicense] = useState(null);
    const [aadhaar, setAadhaar] = useState(null);
    const [loading, setLoading] = useState(false);

    const isSubmitted = user?.isKYCSubmitted;
    const isVerified = user?.isVerified;

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!license && !aadhaar) { toast.error('Please upload at least one document'); return; }
        setLoading(true);
        try {
            const fd = new FormData();
            if (license) fd.append('license', license);
            if (aadhaar) fd.append('aadhaar', aadhaar);
            const res = await authAPI.uploadKYC(fd);
            const updated = res.data.data?.user;
            if (updated) updateUser(updated);
            toast.success('✅ KYC documents uploaded! Pending admin verification.');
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
                <h1 className="text-2xl font-black text-slate-900">KYC Verification</h1>
                <p className="text-sm text-slate-500 mt-1">Upload your driving license and Aadhaar card to get verified.</p>
            </div>

            {/* Status banner */}
            {isVerified ? (
                <div className="mb-6 p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-3">
                    <span className="text-2xl">✅</span>
                    <div>
                        <p className="font-bold text-emerald-800">KYC Verified</p>
                        <p className="text-xs text-emerald-600 mt-0.5">Your identity has been verified. You can list and rent vehicles.</p>
                    </div>
                </div>
            ) : isSubmitted ? (
                <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-center gap-3">
                    <span className="text-2xl">⏳</span>
                    <div>
                        <p className="font-bold text-amber-800">Documents Under Review</p>
                        <p className="text-xs text-amber-700 mt-0.5">Admin is reviewing your submission. Usually takes 24 hours. You can re-upload to replace existing documents.</p>
                    </div>
                </div>
            ) : (
                <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-2xl flex items-center gap-3">
                    <span className="text-2xl">📄</span>
                    <div>
                        <p className="font-bold text-blue-800">KYC Required</p>
                        <p className="text-xs text-blue-700 mt-0.5">Upload your documents to unlock full platform features.</p>
                    </div>
                </div>
            )}

            <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-5">
                <FileDropzone
                    label="Driving License"
                    icon="🪪"
                    accept="image/*,.pdf"
                    file={license}
                    onChange={e => setLicense(e.target.files?.[0] || null)}
                />
                <FileDropzone
                    label="Aadhaar Card"
                    icon="🆔"
                    accept="image/*,.pdf"
                    file={aadhaar}
                    onChange={e => setAadhaar(e.target.files?.[0] || null)}
                />

                <div className="pt-2">
                    <button
                        type="submit"
                        disabled={loading || (!license && !aadhaar)}
                        className="w-full py-3.5 bg-yellow-400 hover:bg-yellow-300 text-slate-900 font-black text-sm rounded-xl transition-all shadow-sm shadow-yellow-200 disabled:opacity-50"
                    >
                        {loading ? '⏳ Uploading...' : isSubmitted ? '🔄 Re-submit KYC Documents' : '📤 Submit KYC Documents'}
                    </button>
                    <p className="text-xs text-slate-400 text-center mt-3">
                        Your documents are encrypted and stored securely. Only used for identity verification.
                    </p>
                </div>
            </form>
        </div>
    );
};

export default KYCUploadPage;
