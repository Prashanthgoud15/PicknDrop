import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { authAPI } from '../../../api/services';
import toast from 'react-hot-toast';

const WishlistPage = () => {
    const [vehicles, setVehicles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [removing, setRemoving] = useState(null);

    useEffect(() => {
        authAPI.getWishlist()
            .then(res => setVehicles(res.data.data?.wishlist || res.data.data || []))
            .catch(() => toast.error('Failed to load wishlist'))
            .finally(() => setLoading(false));
    }, []);

    const removeFromWishlist = async (vehicleId) => {
        setRemoving(vehicleId);
        try {
            await authAPI.toggleWishlist(vehicleId);
            setVehicles(v => v.filter(x => (x._id || x) !== vehicleId));
            toast.success('Removed from wishlist');
        } catch {
            toast.error('Failed to remove');
        } finally {
            setRemoving(null);
        }
    };

    if (loading) return (
        <div className="flex items-center justify-center py-32">
            <div className="w-10 h-10 border-4 border-yellow-400 border-t-transparent rounded-full animate-spin" />
        </div>
    );

    return (
        <div>
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h1 className="text-2xl font-black text-slate-900">Wishlist</h1>
                    <p className="text-sm text-slate-500 mt-0.5">{vehicles.length} saved vehicle{vehicles.length !== 1 ? 's' : ''}</p>
                </div>
                {vehicles.length > 0 && (
                    <Link to="/vehicles" className="px-4 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-white font-bold text-sm rounded-xl transition-all shadow-sm">
                        + Browse More
                    </Link>
                )}
            </div>

            {vehicles.length === 0 ? (
                <div className="text-center py-28 bg-white rounded-2xl border border-dashed border-slate-200">
                    <div className="text-6xl mb-4">❤️</div>
                    <h3 className="text-xl font-bold text-slate-800 mb-2">Your wishlist is empty</h3>
                    <p className="text-slate-400 text-sm mb-6">Browse vehicles and tap ❤️ to save them here for later.</p>
                    <Link to="/vehicles" className="inline-flex items-center gap-2 px-6 py-3 bg-emerald-500 hover:bg-emerald-400 text-white font-bold rounded-xl transition-all shadow-sm">
                        Browse Vehicles →
                    </Link>
                </div>
            ) : (
                <AnimatePresence mode="popLayout">
                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                        {vehicles.map((vehicle, i) => {
                            const v = vehicle.vehicleId || vehicle;
                            const id = v._id || vehicle;
                            return (
                                <motion.div key={id} layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, scale: 0.95 }} transition={{ delay: i * 0.04 }}
                                    className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden hover:shadow-md transition-all group">

                                    {/* Image */}
                                    <div className="relative h-48 bg-slate-100 overflow-hidden">
                                        {v.images?.[0]
                                            ? <img src={v.images[0]} alt={v.vehicleName} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                                            : <div className="w-full h-full flex items-center justify-center text-5xl">🚗</div>}
                                        {/* Remove button */}
                                        <button onClick={() => removeFromWishlist(id)} disabled={removing === id}
                                            className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white shadow-md flex items-center justify-center text-red-400 hover:text-red-600 hover:scale-110 transition-all disabled:opacity-60">
                                            {removing === id ? (
                                                <div className="w-3.5 h-3.5 border-2 border-red-400 border-t-transparent rounded-full animate-spin" />
                                            ) : '❤️'}
                                        </button>
                                        <span className="absolute top-3 left-3 text-[10px] font-bold px-2 py-0.5 rounded-full bg-black/50 text-white capitalize">{v.type}</span>
                                    </div>

                                    {/* Info */}
                                    <div className="p-4">
                                        <h3 className="font-bold text-slate-900 mb-0.5">{v.brand} {v.vehicleName}</h3>
                                        <p className="text-xs text-slate-400 mb-3">
                                            📍 {v.location?.city || '—'} · {v.fuelType} · {v.transmission}
                                        </p>

                                        <div className="flex items-center justify-between mb-4">
                                            <div>
                                                <span className="text-xl font-black text-slate-900">₹{(v.pricePerHour || 0).toLocaleString()}</span>
                                                <span className="text-xs text-slate-400"> /hr</span>
                                            </div>
                                            {v.averageRating > 0 && (
                                                <div className="flex items-center gap-1 text-xs font-bold text-amber-500">
                                                    ⭐ {v.averageRating?.toFixed(1)} <span className="text-slate-300">({v.totalReviews})</span>
                                                </div>
                                            )}
                                        </div>

                                        <Link to={`/vehicles/${id}`}
                                            className="block w-full py-2.5 text-center bg-emerald-500 hover:bg-emerald-400 text-white font-bold text-sm rounded-xl transition-all shadow-sm shadow-emerald-200">
                                            Book Now →
                                        </Link>
                                    </div>
                                </motion.div>
                            );
                        })}
                    </div>
                </AnimatePresence>
            )}
        </div>
    );
};

export default WishlistPage;
