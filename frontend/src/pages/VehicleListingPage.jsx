import { useState, useEffect, useCallback } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { vehicleAPI } from '../api/services';
import VehicleCard from '../components/VehicleCard';
import { SkeletonCard } from '../components/Loader';
import toast from 'react-hot-toast';

const TYPE_OPTS = [
    { value: 'all', label: 'All', icon: '🚘' },
    { value: 'car', label: 'Cars', icon: '🚗' },
    { value: 'bike', label: 'Bikes', icon: '🏍️' },
    { value: 'scooty', label: 'Scooties', icon: '🛵' },
    { value: 'suv', label: 'SUVs', icon: '🚙' },
    { value: 'van', label: 'Vans', icon: '🚐' },
];

const FUEL_OPTS = [
    { value: 'all', label: 'Any Fuel' },
    { value: 'petrol', label: '⛽ Petrol' },
    { value: 'diesel', label: '🛢️ Diesel' },
    { value: 'electric', label: '⚡ Electric' },
    { value: 'cng', label: '🟢 CNG' },
];

const SORT_OPTS = [
    { value: 'latest', label: 'Latest First' },
    { value: 'price_asc', label: 'Price: Low to High' },
    { value: 'price_desc', label: 'Price: High to Low' },
    { value: 'rating', label: 'Top Rated' },
];

const DEFAULT_FILTERS = {
    type: 'all', fuelType: 'all', minPrice: '', maxPrice: '', search: '', sort: 'latest',
    dateFrom: null, dateTo: null,
};

export default function VehicleListingPage() {
    const [params] = useSearchParams();
    const [filters, setFilters] = useState({
        ...DEFAULT_FILTERS,
        search: params.get('search') || '',
        type: params.get('type') || 'all',
    });
    const [vehicles, setVehicles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);
    const [showMobileFilters, setShowMobileFilters] = useState(false);
    const [nearMe, setNearMe] = useState(false);
    const [userCoords, setUserCoords] = useState(null);
    const [geoLoading, setGeoLoading] = useState(false);
    const [fallbackVehicles, setFallbackVehicles] = useState([]);
    const LIMIT = 9;

    const handleNearMe = () => {
        if (nearMe) { setNearMe(false); setUserCoords(null); return; }
        if (!navigator.geolocation) { toast.error('Geolocation not supported by your browser'); return; }
        setGeoLoading(true);
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                setUserCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
                setNearMe(true);
                setGeoLoading(false);
                setPage(1);
            },
            () => {
                toast.error('Location access denied. Please allow location in browser settings.');
                setGeoLoading(false);
            }
        );
    };

    const setFilter = (key, val) => {
        setFilters(p => ({ ...p, [key]: val }));
        setPage(1);
    };

    const clearFilters = () => { setFilters(DEFAULT_FILTERS); setPage(1); };

    const activeCount = [
        filters.type !== 'all', filters.fuelType !== 'all', filters.minPrice, filters.maxPrice,
        filters.dateFrom, filters.dateTo,
    ].filter(Boolean).length;

    const fetchVehicles = useCallback(async () => {
        setLoading(true);
        try {
            const query = { page, limit: LIMIT };
            if (filters.type !== 'all') query.type = filters.type;
            if (filters.fuelType !== 'all') query.fuelType = filters.fuelType;
            if (filters.search) query.search = filters.search;
            if (filters.minPrice) query.minPrice = filters.minPrice;
            if (filters.maxPrice) query.maxPrice = filters.maxPrice;
            if (filters.sort === 'price_asc') { query.sortBy = 'pricePerDay'; query.order = 'asc'; }
            else if (filters.sort === 'price_desc') { query.sortBy = 'pricePerDay'; query.order = 'desc'; }
            else if (filters.sort === 'rating') { query.sortBy = 'averageRating'; query.order = 'desc'; }
            else { query.sortBy = 'createdAt'; query.order = 'desc'; }
            if (filters.dateFrom) query.startDate = filters.dateFrom.toISOString();
            if (filters.dateTo) query.endDate = filters.dateTo.toISOString();
            if (nearMe && userCoords) {
                query.lat = userCoords.lat;
                query.lng = userCoords.lng;
                query.radius = 25; // 25km
            }

            const res = await vehicleAPI.getAll(query);
            setVehicles(res.data?.data || []);
            setTotal(res.data?.total || 0);
        } catch {
            setVehicles([]);
        } finally {
            setLoading(false);
        }
    }, [filters, page]);

    // Load fallback vehicles when search returns nothing
    useEffect(() => {
        if (!loading && vehicles.length === 0 && (filters.search || filters.type !== 'all')) {
            vehicleAPI.getAll({ limit: 6, sortBy: 'averageRating', order: 'desc' })
                .then(r => setFallbackVehicles(r.data?.data || []))
                .catch(() => {});
        } else {
            setFallbackVehicles([]);
        }
    }, [loading, vehicles.length, filters.search, filters.type]);

    useEffect(() => { fetchVehicles(); }, [fetchVehicles]);
    useEffect(() => { if (nearMe) fetchVehicles(); }, [nearMe, userCoords]);

    const totalPages = Math.ceil(total / LIMIT);

    return (
        <div className="bg-gray-50 min-h-screen pt-16">
            {/* Page Header */}
            <div className="bg-white border-b border-gray-200 py-6">
                <div className="site-container">
                    <h1 className="text-xl font-black text-gray-900">Browse Vehicles</h1>
                    <p className="text-sm text-gray-500 mt-0.5">{total > 0 ? `${total} vehicles available` : 'Searching...'}</p>
                </div>
            </div>

            <div className="site-container py-6">
                {/* Search + Sort bar */}
                <div className="flex flex-col sm:flex-row gap-3 mb-6">
                    <div className="relative flex-1">
                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400">🔍</span>
                        <input
                            type="text"
                            placeholder="Search by name, city, brand..."
                            value={filters.search}
                            onChange={e => setFilter('search', e.target.value)}
                            className="form-input pl-10"
                        />
                    </div>
                    <button
                        onClick={handleNearMe}
                        disabled={geoLoading}
                        className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold border-2 transition-all ${
                            nearMe
                                ? 'bg-blue-500 border-blue-500 text-white shadow-sm shadow-blue-200'
                                : 'border-gray-200 text-gray-600 hover:border-blue-300 bg-white'
                        } disabled:opacity-60`}
                    >
                        {geoLoading ? <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" /> : '📍'}
                        {nearMe ? 'Near Me ✓' : 'Near Me'}
                    </button>
                    <select
                        value={filters.sort}
                        onChange={e => setFilter('sort', e.target.value)}
                        className="form-input sm:w-48"
                    >
                        {SORT_OPTS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </select>
                    {/* Mobile filter btn */}
                    <button
                        onClick={() => setShowMobileFilters(p => !p)}
                        className="sm:hidden btn-secondary flex items-center gap-2"
                    >
                        🔧 Filters {activeCount > 0 && <span className="bg-yellow-400 text-gray-900 text-xs font-bold px-1.5 py-0.5 rounded">{activeCount}</span>}
                    </button>
                </div>

                {/* Type chips */}
                <div className="flex flex-wrap gap-2 mb-6">
                    {TYPE_OPTS.map(t => (
                        <button
                            key={t.value}
                            onClick={() => setFilter('type', t.value)}
                            className={`flex items-center gap-1.5 px-4 py-2 rounded-full border text-sm font-semibold transition-all ${filters.type === t.value
                                    ? 'bg-yellow-400 border-yellow-400 text-gray-900 shadow-sm'
                                    : 'bg-white border-gray-200 text-gray-600 hover:border-yellow-300'
                                }`}
                        >
                            {t.icon} {t.label}
                        </button>
                    ))}
                    {activeCount > 0 && (
                        <button
                            onClick={clearFilters}
                            className="px-3 py-2 rounded-full border border-red-200 text-red-500 text-xs font-semibold hover:bg-red-50 transition-colors"
                        >
                            ✕ Clear
                        </button>
                    )}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                    {/* Sidebar Filters */}
                    <aside className={`lg:block ${showMobileFilters ? 'block' : 'hidden'}`}>
                        <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-5 sticky top-20">
                            <div className="flex items-center justify-between">
                                <h3 className="font-bold text-gray-900 text-sm">Filters</h3>
                                {activeCount > 0 && (
                                    <button onClick={clearFilters} className="text-xs text-red-500 font-semibold hover:text-red-600">Clear all</button>
                                )}
                            </div>

                            {/* Trip Dates */}
                            <div>
                                <p className="form-label">Trip Dates (optional)</p>
                                <div className="space-y-2">
                                    <DatePicker
                                        selected={filters.dateFrom}
                                        onChange={d => setFilter('dateFrom', d)}
                                        selectsStart
                                        startDate={filters.dateFrom}
                                        endDate={filters.dateTo}
                                        minDate={new Date()}
                                        dateFormat="dd MMM yyyy"
                                        placeholderText="Pickup date"
                                        className="form-input text-xs w-full"
                                        isClearable
                                    />
                                    <DatePicker
                                        selected={filters.dateTo}
                                        onChange={d => setFilter('dateTo', d)}
                                        selectsEnd
                                        startDate={filters.dateFrom}
                                        endDate={filters.dateTo}
                                        minDate={filters.dateFrom || new Date()}
                                        dateFormat="dd MMM yyyy"
                                        placeholderText="Return date"
                                        className="form-input text-xs w-full"
                                        isClearable
                                    />
                                </div>
                                {filters.dateFrom && filters.dateTo && (
                                    <p className="text-[10px] text-emerald-600 font-bold mt-1.5">✓ Showing only available vehicles</p>
                                )}
                            </div>

                            {/* Fuel */}
                            <div>
                                <p className="form-label">Fuel Type</p>
                                <div className="space-y-1">
                                    {FUEL_OPTS.map(o => (
                                        <label key={o.value} className={`flex items-center gap-2.5 px-3 py-2 rounded-lg cursor-pointer text-sm font-medium transition-colors ${filters.fuelType === o.value ? 'bg-yellow-50 text-yellow-700' : 'text-gray-700 hover:bg-gray-50'
                                            }`}>
                                            <input
                                                type="radio" name="fuel" value={o.value}
                                                checked={filters.fuelType === o.value}
                                                onChange={() => setFilter('fuelType', o.value)}
                                                className="accent-yellow-400"
                                            />
                                            {o.label}
                                        </label>
                                    ))}
                                </div>
                            </div>

                            {/* Price */}
                            <div>
                                <p className="form-label">Price / Day (₹)</p>
                                <div className="grid grid-cols-2 gap-2">
                                    <input
                                        type="number" min="0" placeholder="Min"
                                        value={filters.minPrice}
                                        onChange={e => setFilter('minPrice', e.target.value)}
                                        className="form-input text-xs"
                                    />
                                    <input
                                        type="number" min="0" placeholder="Max"
                                        value={filters.maxPrice}
                                        onChange={e => setFilter('maxPrice', e.target.value)}
                                        className="form-input text-xs"
                                    />
                                </div>
                            </div>
                        </div>
                    </aside>

                    {/* Vehicle Grid */}
                    <div className="lg:col-span-3">
                        {loading ? (
                            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                                {Array(LIMIT).fill(0).map((_, i) => <SkeletonCard key={i} />)}
                            </div>
                        ) : vehicles.length === 0 ? (
                            <div>
                                {/* Not found message */}
                                <div className="bg-white rounded-xl border border-gray-200 p-10 text-center mb-8">
                                    <p className="text-5xl mb-4">🔍</p>
                                    <h3 className="text-lg font-bold text-gray-900 mb-2">
                                        No vehicles found
                                        {filters.search ? ` for "${filters.search}"` : ''}
                                    </h3>
                                    <p className="text-gray-500 text-sm mb-1">
                                        {filters.search
                                            ? `We couldn't find any vehicles matching that city, pincode, brand or model.`
                                            : 'Try adjusting your filters.'}
                                    </p>
                                    <p className="text-gray-400 text-xs mb-6">
                                        Tip: Try searching by city name (e.g. "Chennai"), pincode (e.g. "600001"), brand (e.g. "Honda") or model (e.g. "Activa")
                                    </p>
                                    <div className="flex flex-wrap gap-3 justify-center">
                                        <button onClick={clearFilters}
                                            className="px-5 py-2.5 bg-yellow-400 hover:bg-yellow-300 text-gray-900 font-bold text-sm rounded-xl transition-all">
                                            Browse All Vehicles
                                        </button>
                                        {filters.search && (
                                            <button onClick={() => setFilter('search', '')}
                                                className="px-5 py-2.5 border-2 border-gray-200 hover:border-yellow-300 text-gray-700 font-bold text-sm rounded-xl transition-all">
                                                Clear Search Only
                                            </button>
                                        )}
                                    </div>
                                </div>

                                {/* Fallback: show popular vehicles */}
                                {fallbackVehicles.length > 0 && (
                                    <div>
                                        <p className="text-sm font-bold text-gray-500 uppercase tracking-wide mb-4">
                                            ⭐ Popular vehicles you might like
                                        </p>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                                            {fallbackVehicles.map((v, i) => (
                                                <VehicleCard key={v._id} vehicle={v} index={i} />
                                            ))}
                                        </div>
                                        <div className="mt-6 text-center">
                                            <button onClick={clearFilters}
                                                className="text-sm font-bold text-yellow-600 hover:text-yellow-700 underline underline-offset-2 transition-colors">
                                                View all available vehicles →
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <>
                                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                                    {vehicles.map((v, i) => <VehicleCard key={v._id} vehicle={v} index={i} />)}
                                </div>

                                {/* Pagination */}
                                {totalPages > 1 && (
                                    <div className="flex items-center justify-center gap-2 mt-8">
                                        <button
                                            disabled={page <= 1}
                                            onClick={() => setPage(p => Math.max(1, p - 1))}
                                            className="btn-secondary px-4 py-2 disabled:opacity-40"
                                        >
                                            ← Prev
                                        </button>
                                        <span className="text-sm font-semibold text-gray-700 px-3">
                                            {page} / {totalPages}
                                        </span>
                                        <button
                                            disabled={page >= totalPages}
                                            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                                            className="btn-secondary px-4 py-2 disabled:opacity-40"
                                        >
                                            Next →
                                        </button>
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
