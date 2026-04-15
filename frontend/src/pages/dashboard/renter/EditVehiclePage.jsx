import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { vehicleAPI } from '../../../api/services';
import toast from 'react-hot-toast';

const VEHICLE_TYPES = ['car', 'bike', 'scooty', 'truck', 'van', 'suv'];
const FUEL_TYPES = ['petrol', 'diesel', 'electric', 'cng', 'hybrid'];
const TRANSMISSIONS = ['manual', 'automatic'];
const FEATURES_LIST = ['GPS', 'Bluetooth', 'Sunroof', 'AC', 'Backup Camera', 'Leather Seats', 'USB Charging', 'Cruise Control'];

const STEPS = ['Details', 'Specs & Pricing', 'Location', 'Photos'];

const Step = ({ n, current, label }) => (
    <div className={`flex items-center gap-2 ${n < current ? 'text-emerald-600' : n === current ? 'text-slate-900' : 'text-slate-300'}`}>
        <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-black border-2 transition-all
            ${n < current ? 'bg-emerald-500 border-emerald-500 text-white' :
                n === current ? 'border-yellow-400 bg-yellow-50 text-yellow-700' :
                    'border-slate-200 bg-white'}`}>
            {n < current ? '✓' : n}
        </div>
        <span className="text-xs font-bold hidden sm:block">{label}</span>
    </div>
);

const EditVehiclePage = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [step, setStep] = useState(1);
    const [loading, setLoading] = useState(false);
    const [fetching, setFetching] = useState(true);
    const [geocoding, setGeocoding] = useState(false);
    const [existingImages, setExistingImages] = useState([]);
    const [newImages, setNewImages] = useState([]);
    const [previews, setPreviews] = useState([]);

    const [form, setForm] = useState({
        vehicleName: '', brand: '', model: '',
        yearOfManufacture: new Date().getFullYear(),
        type: 'car', fuelType: 'petrol', transmission: 'manual',
        seatingCapacity: 4,
        pricePerHour: '', pricePerDay: '',
        description: '', features: [],
        locationCity: '', locationState: '', locationPincode: '',
        locationAddress: '', locationLat: '', locationLng: '',
    });

    const set = (key, val) => setForm(f => ({ ...f, [key]: val }));

    useEffect(() => {
        vehicleAPI.getOne(id)
            .then(res => {
                const v = res.data.data?.vehicle || res.data.data;
                setForm({
                    vehicleName: v.vehicleName || '',
                    brand: v.brand || '',
                    model: v.model || '',
                    yearOfManufacture: v.yearOfManufacture || new Date().getFullYear(),
                    type: v.type || 'car',
                    fuelType: v.fuelType || 'petrol',
                    transmission: v.transmission || 'manual',
                    seatingCapacity: v.seatingCapacity || 4,
                    pricePerHour: v.pricePerHour || '',
                    pricePerDay: v.pricePerDay || '',
                    description: v.description || '',
                    features: v.features || [],
                    locationCity: v.location?.city || '',
                    locationState: v.location?.state || '',
                    locationPincode: v.location?.pincode || '',
                    locationAddress: v.location?.address || '',
                    locationLat: v.location?.coordinates?.[1]?.toString() || '',
                    locationLng: v.location?.coordinates?.[0]?.toString() || '',
                });
                setExistingImages(v.images || []);
            })
            .catch(() => { toast.error('Failed to load vehicle'); navigate('/renter/vehicles'); })
            .finally(() => setFetching(false));
    }, [id, navigate]);

    const toggleFeature = (f) => {
        setForm(p => ({
            ...p,
            features: p.features.includes(f) ? p.features.filter(x => x !== f) : [...p.features, f],
        }));
    };

    const handleNewImages = (e) => {
        const files = Array.from(e.target.files).slice(0, 10 - existingImages.length);
        setNewImages(files);
        setPreviews(files.map(f => URL.createObjectURL(f)));
    };

    const removeExistingImage = (i) => setExistingImages(prev => prev.filter((_, idx) => idx !== i));
    const removeNewImage = (i) => {
        setNewImages(prev => prev.filter((_, idx) => idx !== i));
        setPreviews(prev => prev.filter((_, idx) => idx !== i));
    };

    const validateStep = () => {
        if (step === 1) {
            if (!form.brand.trim()) return 'Brand is required';
            if (!form.vehicleName.trim()) return 'Vehicle name is required';
        }
        if (step === 2) {
            if (!form.pricePerHour || form.pricePerHour <= 0) return 'Price per hour is required';
        }
        if (step === 3) {
            if (!form.locationCity.trim()) return 'City is required';
            if (!form.locationState.trim()) return 'State is required';
        }
        return null;
    };

    const next = async () => {
        const err = validateStep();
        if (err) { toast.error(err); return; }
        if (step === 3) {
            setGeocoding(true);
            try {
                const q = encodeURIComponent(`${form.locationCity}, ${form.locationState}, India`);
                const res = await fetch(
                    `https://nominatim.openstreetmap.org/search?q=${q}&format=json&limit=1&countrycodes=in`,
                    { headers: { 'User-Agent': 'PicknDropApp/1.0 contact@picknddrop.com' } }
                );
                const results = await res.json();
                if (results.length > 0) {
                    set('locationLat', parseFloat(results[0].lat).toFixed(6));
                    set('locationLng', parseFloat(results[0].lon).toFixed(6));
                    toast.success(`📍 Location pinned: ${results[0].display_name.split(',').slice(0, 2).join(',')}`);
                } else {
                    toast('Location not found — coordinates unchanged', { icon: '⚠️' });
                }
            } catch {
                toast('Geocoding unavailable', { icon: '⚠️' });
            } finally {
                setGeocoding(false);
            }
        }
        setStep(s => Math.min(s + 1, 4));
    };

    const handleSubmit = async () => {
        if (existingImages.length === 0 && newImages.length === 0) {
            toast.error('At least one photo is required');
            return;
        }
        setLoading(true);
        try {
            const fd = new FormData();
            fd.append('vehicleName', form.vehicleName);
            fd.append('brand', form.brand);
            fd.append('type', form.type);
            fd.append('fuelType', form.fuelType);
            fd.append('transmission', form.transmission);
            fd.append('seatingCapacity', form.seatingCapacity);
            fd.append('yearOfManufacture', form.yearOfManufacture);
            fd.append('description', form.description);
            fd.append('pricePerHour', form.pricePerHour);
            if (form.pricePerDay) fd.append('pricePerDay', form.pricePerDay);
            fd.append('locationAddress', form.locationAddress || `${form.locationCity}, ${form.locationState}`);
            fd.append('locationCity', form.locationCity);
            fd.append('locationState', form.locationState);
            fd.append('locationPincode', form.locationPincode);
            if (form.locationLng) fd.append('locationLng', form.locationLng);
            if (form.locationLat) fd.append('locationLat', form.locationLat);
            fd.append('features', JSON.stringify(form.features));
            fd.append('existingImages', JSON.stringify(existingImages));
            newImages.forEach(img => fd.append('images', img));

            await vehicleAPI.update(id, fd);
            toast.success('✅ Vehicle updated successfully!');
            navigate('/renter/vehicles');
        } catch (err) {
            toast.error(err?.response?.data?.message || 'Failed to update vehicle');
        } finally {
            setLoading(false);
        }
    };

    if (fetching) return (
        <div className="flex items-center justify-center py-32">
            <div className="w-10 h-10 border-4 border-yellow-400 border-t-transparent rounded-full animate-spin" />
        </div>
    );

    const inputClass = "w-full px-4 py-3 rounded-xl border border-slate-200 text-sm font-medium focus:outline-none focus:border-yellow-400 focus:ring-2 focus:ring-yellow-100";
    const labelClass = "block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1.5";

    return (
        <div className="max-w-2xl mx-auto">
            <div className="mb-8">
                <h1 className="text-2xl font-black text-slate-900">Edit Vehicle</h1>
                <p className="text-sm text-slate-500 mt-1">Update your vehicle listing details</p>
            </div>

            {/* Stepper */}
            <div className="flex items-center gap-3 mb-8 bg-white p-4 rounded-2xl border border-slate-100">
                {STEPS.map((label, i) => (
                    <div key={i} className="flex items-center gap-2 flex-1">
                        <Step n={i + 1} current={step} label={label} />
                        {i < STEPS.length - 1 && <div className={`flex-1 h-0.5 rounded-full ${i + 1 < step ? 'bg-emerald-400' : 'bg-slate-100'}`} />}
                    </div>
                ))}
            </div>

            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">

                {/* STEP 1 */}
                {step === 1 && (
                    <div className="space-y-4">
                        <h2 className="font-black text-slate-900 mb-4">Basic Details</h2>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className={labelClass}>Brand *</label>
                                <input value={form.brand} onChange={e => set('brand', e.target.value)} placeholder="e.g. Bajaj" className={inputClass} />
                            </div>
                            <div>
                                <label className={labelClass}>Type</label>
                                <select value={form.type} onChange={e => set('type', e.target.value)} className={inputClass + ' bg-white'}>
                                    {VEHICLE_TYPES.map(t => <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
                                </select>
                            </div>
                        </div>
                        <div>
                            <label className={labelClass}>Vehicle Title *</label>
                            <input value={form.vehicleName} onChange={e => set('vehicleName', e.target.value)} placeholder="e.g. Bajaj Pulsar 150" className={inputClass} />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className={labelClass}>Model</label>
                                <input value={form.model} onChange={e => set('model', e.target.value)} placeholder="e.g. Pulsar 150" className={inputClass} />
                            </div>
                            <div>
                                <label className={labelClass}>Year</label>
                                <input type="number" value={form.yearOfManufacture} onChange={e => set('yearOfManufacture', parseInt(e.target.value))} min="2000" max={new Date().getFullYear()} className={inputClass} />
                            </div>
                        </div>
                        <div>
                            <label className={labelClass}>Description</label>
                            <textarea rows={3} value={form.description} onChange={e => set('description', e.target.value)}
                                className={inputClass + ' resize-none'} placeholder="Describe condition, rules..." />
                        </div>
                    </div>
                )}

                {/* STEP 2 */}
                {step === 2 && (
                    <div className="space-y-4">
                        <h2 className="font-black text-slate-900 mb-4">Specs & Pricing</h2>
                        <div className="grid grid-cols-3 gap-3">
                            <div>
                                <label className={labelClass}>Fuel</label>
                                <select value={form.fuelType} onChange={e => set('fuelType', e.target.value)} className={inputClass + ' bg-white'}>
                                    {FUEL_TYPES.map(t => <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
                                </select>
                            </div>
                            <div>
                                <label className={labelClass}>Transmission</label>
                                <select value={form.transmission} onChange={e => set('transmission', e.target.value)} className={inputClass + ' bg-white'}>
                                    {TRANSMISSIONS.map(t => <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
                                </select>
                            </div>
                            <div>
                                <label className={labelClass}>Seats</label>
                                <input type="number" min="1" max="50" value={form.seatingCapacity} onChange={e => set('seatingCapacity', parseInt(e.target.value))} className={inputClass} />
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className={labelClass}>Price / Hour (₹) *</label>
                                <input type="number" min="1" value={form.pricePerHour} onChange={e => set('pricePerHour', e.target.value)} className={inputClass} />
                            </div>
                            <div>
                                <label className={labelClass}>Price / Day (₹)</label>
                                <input type="number" min="1" value={form.pricePerDay} onChange={e => set('pricePerDay', e.target.value)} className={inputClass} />
                            </div>
                        </div>
                        <div>
                            <label className={labelClass}>Features</label>
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                {FEATURES_LIST.map(f => (
                                    <button key={f} type="button" onClick={() => toggleFeature(f)}
                                        className={`px-3 py-2 rounded-xl text-xs font-bold border-2 transition-all ${form.features.includes(f) ? 'border-yellow-400 bg-yellow-50 text-yellow-700' : 'border-slate-200 text-slate-500 hover:border-slate-300'}`}>
                                        {f}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                {/* STEP 3 */}
                {step === 3 && (
                    <div className="space-y-4">
                        <h2 className="font-black text-slate-900 mb-4">Location</h2>
                        <div>
                            <label className={labelClass}>Full Address</label>
                            <input value={form.locationAddress} onChange={e => set('locationAddress', e.target.value)} placeholder="Street address, landmark..." className={inputClass} />
                        </div>
                        <div>
                            <label className={labelClass}>City *</label>
                            <input value={form.locationCity} onChange={e => set('locationCity', e.target.value)} placeholder="e.g. Bangalore" className={inputClass} />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className={labelClass}>State *</label>
                                <input value={form.locationState} onChange={e => set('locationState', e.target.value)} placeholder="e.g. Karnataka" className={inputClass} />
                            </div>
                            <div>
                                <label className={labelClass}>Pincode</label>
                                <input value={form.locationPincode} onChange={e => set('locationPincode', e.target.value)} placeholder="e.g. 560001" className={inputClass} />
                            </div>
                        </div>
                        <div className="p-4 bg-blue-50 rounded-xl border border-blue-100">
                            <p className="text-xs text-blue-700 font-medium">📍 Showing in <strong>{form.locationCity || 'your city'}</strong></p>
                            {form.locationLat && (
                                <p className="text-xs text-emerald-700 font-medium mt-1.5">✅ Coordinates: {form.locationLat}, {form.locationLng}</p>
                            )}
                        </div>
                    </div>
                )}

                {/* STEP 4 */}
                {step === 4 && (
                    <div className="space-y-4">
                        <h2 className="font-black text-slate-900 mb-4">Photos</h2>
                        {existingImages.length > 0 && (
                            <>
                                <p className="text-xs font-bold text-slate-500 uppercase tracking-wide">Current Photos</p>
                                <div className="grid grid-cols-3 gap-3 mb-4">
                                    {existingImages.map((src, i) => (
                                        <div key={i} className="relative rounded-xl overflow-hidden h-28 bg-slate-100 group">
                                            <img src={src} alt="" className="w-full h-full object-cover" />
                                            <button onClick={() => removeExistingImage(i)}
                                                className="absolute top-1.5 right-1.5 w-6 h-6 bg-red-500 text-white rounded-full text-xs opacity-0 group-hover:opacity-100 transition-all flex items-center justify-center font-bold">
                                                ×
                                            </button>
                                            {i === 0 && <span className="absolute bottom-1.5 left-1.5 bg-black/60 text-white text-[10px] px-1.5 py-0.5 rounded-full font-bold">Cover</span>}
                                        </div>
                                    ))}
                                </div>
                            </>
                        )}
                        <label className="block w-full border-2 border-dashed border-slate-200 hover:border-yellow-400 rounded-2xl p-6 text-center cursor-pointer transition-all">
                            <div className="text-3xl mb-2">📸</div>
                            <p className="font-bold text-slate-700 text-sm">Add more photos</p>
                            <p className="text-xs text-slate-400 mt-1">Up to {10 - existingImages.length} more · JPG, PNG, WEBP</p>
                            <input type="file" accept="image/*" multiple onChange={handleNewImages} className="hidden" />
                        </label>
                        {previews.length > 0 && (
                            <div className="grid grid-cols-3 gap-3">
                                {previews.map((src, i) => (
                                    <div key={i} className="relative rounded-xl overflow-hidden h-28 bg-slate-100 group">
                                        <img src={src} alt="" className="w-full h-full object-cover" />
                                        <button onClick={() => removeNewImage(i)}
                                            className="absolute top-1.5 right-1.5 w-6 h-6 bg-red-500 text-white rounded-full text-xs opacity-0 group-hover:opacity-100 transition-all flex items-center justify-center font-bold">
                                            ×
                                        </button>
                                        <span className="absolute bottom-1.5 left-1.5 bg-blue-500/80 text-white text-[10px] px-1.5 py-0.5 rounded-full font-bold">New</span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {/* Nav */}
                {step === 3 && geocoding && (
                    <div className="flex items-center gap-2 text-xs text-blue-600 font-medium mt-4">
                        <div className="w-3.5 h-3.5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                        Detecting coordinates for {form.locationCity}...
                    </div>
                )}
                <div className="flex gap-3 mt-8 pt-6 border-t border-slate-100">
                    {step > 1 && (
                        <button onClick={() => setStep(s => s - 1)}
                            className="flex-1 py-3 rounded-xl border border-slate-200 text-slate-700 font-bold text-sm hover:bg-slate-50 transition-all">
                            ← Back
                        </button>
                    )}
                    {step < 4 ? (
                        <button onClick={next} disabled={geocoding}
                            className="flex-1 py-3 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-slate-900 font-bold text-sm transition-all shadow-sm disabled:opacity-60 flex items-center justify-center gap-2">
                            {geocoding ? <><span className="w-4 h-4 border-2 border-slate-700 border-t-transparent rounded-full animate-spin" />Detecting...</> : 'Continue →'}
                        </button>
                    ) : (
                        <button onClick={handleSubmit} disabled={loading}
                            className="flex-1 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white font-bold text-sm transition-all shadow-sm disabled:opacity-60">
                            {loading ? '⏳ Saving...' : '✅ Save Changes'}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};

export default EditVehiclePage;
