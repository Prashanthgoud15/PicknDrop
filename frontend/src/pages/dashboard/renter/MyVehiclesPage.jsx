import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { vehicleAPI } from '../../../api/services';
import toast from 'react-hot-toast';

const STATUS_STYLE = {
    available: { label: 'Available', bg: 'bg-emerald-100 text-emerald-700' },
    pending: { label: 'Pending Approval', bg: 'bg-amber-100 text-amber-700' },
    inactive: { label: 'Inactive', bg: 'bg-slate-100 text-slate-500' },
};

const getVehicleStatus = (vehicle) => {
    if (!vehicle.isApproved) return 'pending';
    if (!vehicle.isActive) return 'inactive';
    return 'available';
};

const VehicleCard = ({ vehicle, onDelete }) => {
    const [deleting, setDeleting] = useState(false);
    const [confirmDelete, setConfirmDelete] = useState(false);
    const status = getVehicleStatus(vehicle);
    const s = STATUS_STYLE[status];
    const navigate = useNavigate();

    const handleDelete = async () => {
        setDeleting(true);
        try {
            await vehicleAPI.delete(vehicle._id);
            toast.success('Vehicle removed');
            onDelete(vehicle._id);
        } catch {
            toast.error('Failed to delete');
        } finally {
            setDeleting(false);
            setConfirmDelete(false);
        }
    };

    return (
        <motion.div
            layout
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden hover:shadow-md transition-all group"
        >
            {/* Image */}
            <div className="relative h-44 bg-slate-100">
                {vehicle.images?.[0] ? (
                    <img src={vehicle.images[0]} alt={vehicle.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                ) : (
                    <div className="w-full h-full flex items-center justify-center text-5xl">🚗</div>
                )}
                <span className={`absolute top-3 left-3 text-xs font-bold px-2.5 py-1 rounded-full ${s.bg}`}>
                    {s.label}
                </span>
            </div>

            {/* Info */}
            <div className="p-4">
                <h3 className="font-bold text-slate-900 text-base leading-tight mb-1">
                    {vehicle.brand} {vehicle.vehicleName} <span className="text-slate-400 font-normal">({vehicle.yearOfManufacture})</span>
                </h3>
                <p className="text-xs text-slate-500 mb-3">{vehicle.location?.city || '—'} · {vehicle.type}</p>

                <div className="flex items-center justify-between mb-4">
                    <div>
                        <span className="text-lg font-black text-slate-900">₹{(vehicle.pricePerHour || vehicle.pricePerDay || 0).toLocaleString()}</span>
                        <span className="text-xs text-slate-400"> /hr</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                        {!vehicle.isApproved && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-600">⏳ Approval Pending</span>
                        )}
                    </div>
                </div>

                <div className="flex gap-2">
                    <button
                        onClick={() => navigate(`/renter/vehicles/edit/${vehicle._id}`)}
                        className="flex-1 py-2 text-xs font-bold rounded-xl border border-slate-200 text-slate-700 hover:border-yellow-400 hover:text-yellow-600 transition-all"
                    >
                        ✏️ Edit
                    </button>
                    {!confirmDelete ? (
                        <button
                            onClick={() => setConfirmDelete(true)}
                            className="flex-1 py-2 text-xs font-bold rounded-xl border border-slate-200 text-slate-700 hover:border-red-300 hover:text-red-500 transition-all"
                        >
                            🗑️ Delete
                        </button>
                    ) : (
                        <button
                            onClick={handleDelete}
                            disabled={deleting}
                            className="flex-1 py-2 text-xs font-bold rounded-xl bg-red-500 text-white hover:bg-red-600 transition-all"
                        >
                            {deleting ? '...' : '⚠️ Confirm'}
                        </button>
                    )}
                </div>
            </div>
        </motion.div>
    );
};

const MyVehiclesPage = () => {
    const [vehicles, setVehicles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('all');

    useEffect(() => {
        vehicleAPI.getMyVehicles()
            .then(res => setVehicles(res.data.data?.vehicles || []))
            .catch(() => toast.error('Failed to load vehicles'))
            .finally(() => setLoading(false));
    }, []);

    const handleDelete = (id) => setVehicles(v => v.filter(x => x._id !== id));

    const filtered = filter === 'all' ? vehicles
        : filter === 'active' ? vehicles.filter(v => v.isApproved && v.isActive)
        : filter === 'pending' ? vehicles.filter(v => !v.isApproved)
        : filter === 'inactive' ? vehicles.filter(v => !v.isActive)
        : vehicles;

    if (loading) return (
        <div className="flex items-center justify-center py-32">
            <div className="w-10 h-10 border-4 border-yellow-400 border-t-transparent rounded-full animate-spin" />
        </div>
    );

    return (
        <div>
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h1 className="text-2xl font-black text-slate-900">My Vehicles</h1>
                    <p className="text-sm text-slate-500 mt-0.5">{vehicles.length} vehicle{vehicles.length !== 1 ? 's' : ''} listed</p>
                </div>
                <Link
                    to="/renter/add-vehicle"
                    className="flex items-center gap-2 px-4 py-2.5 bg-yellow-400 hover:bg-yellow-300 text-slate-900 font-bold text-sm rounded-xl transition-all shadow-sm"
                >
                    <span className="text-lg">+</span> Add Vehicle
                </Link>
            </div>

            {/* Filter tabs */}
            {vehicles.length > 0 && (
                <div className="flex gap-2 mb-6 flex-wrap">
                    {['all', 'active', 'pending', 'inactive'].map(f => (
                        <button
                            key={f}
                            onClick={() => setFilter(f)}
                            className={`px-3 py-1.5 rounded-full text-xs font-bold capitalize transition-all ${filter === f
                                ? 'bg-slate-900 text-white'
                                : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}
                        >
                            {f === 'all' ? `All (${vehicles.length})` : f}
                        </button>
                    ))}
                </div>
            )}

            {/* Empty state */}
            {filtered.length === 0 && (
                <div className="text-center py-24 bg-white rounded-2xl border border-dashed border-slate-200">
                    <div className="text-6xl mb-4">🚗</div>
                    <h3 className="text-xl font-bold text-slate-800 mb-2">No vehicles yet</h3>
                    <p className="text-slate-500 mb-6 text-sm">List your first vehicle and start earning today!</p>
                    <Link to="/renter/add-vehicle" className="inline-flex items-center gap-2 px-5 py-3 bg-yellow-400 hover:bg-yellow-300 text-slate-900 font-bold rounded-xl transition-all">
                        + Add Your First Vehicle
                    </Link>
                </div>
            )}

            {/* Grid */}
            <AnimatePresence mode="popLayout">
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                    {filtered.map(v => (
                        <VehicleCard key={v._id} vehicle={v} onDelete={handleDelete} />
                    ))}
                </div>
            </AnimatePresence>
        </div>
    );
};

export default MyVehiclesPage;
