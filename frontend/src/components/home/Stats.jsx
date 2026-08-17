import { useState, useEffect } from 'react';
import { adminAPI } from '../../api/services';

const STATS_FALLBACK = [
    { value: '—', label: 'Happy Renters' },
    { value: '—', label: 'Vehicles Listed' },
    { value: '—', label: 'Cities Served' },
    { value: '—', label: 'Avg. Rating' },
];

const Stats = () => {
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        adminAPI.getPublicStats()
            .then(res => {
                const data = res.data.data;
                const formattedStats = [
                    { value: `${data.totalUsers}+`, label: 'Happy Renters' },
                    { value: `${data.vehiclesListed}+`, label: 'Vehicles Listed' },
                    { value: `${data.citiesServed}+`, label: 'Cities Served' },
                    { value: data.avgRating ? `${data.avgRating}★` : 'New', label: 'Avg. Rating' },
                ];
                setStats(formattedStats);
            })
            .catch(() => setStats(STATS_FALLBACK))
            .finally(() => setLoading(false));
    }, []);

    const displayStats = stats || STATS_FALLBACK;

    return (
        <div className="bg-gray-50 border-b border-gray-200">
            <div className="site-container">
                <div className="grid grid-cols-2 lg:grid-cols-4">
                    {displayStats.map((s, i) => (
                        <div
                            key={s.label}
                            className={`flex flex-col items-center py-6 px-4 ${i < displayStats.length - 1 ? 'border-r border-gray-200' : ''
                                }`}
                        >
                            <span className="text-2xl font-black text-gray-900 tracking-tight">
                                {loading ? <span className="animate-pulse text-gray-300">...</span> : s.value}
                            </span>
                            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider mt-1">{s.label}</span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default Stats;
