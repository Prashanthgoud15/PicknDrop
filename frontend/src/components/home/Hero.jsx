import { Link, useNavigate } from 'react-router-dom';

const Hero = ({ search, setSearch, searchHref }) => {
    const navigate = useNavigate();
    const handleKeyDown = (e) => {
        if (e.key === 'Enter') navigate(searchHref);
    };
    return (
        <section className="bg-white pt-16">
            {/* Yellow Header Banner */}
            <div className="bg-yellow-400 py-14 md:py-20">
                <div className="site-container">
                    <div className="max-w-3xl mx-auto text-center">
                        <h1 className="text-3xl md:text-5xl font-black text-gray-900 tracking-tight mb-3">
                            Rent a Vehicle. <span className="text-white">Go Anywhere.</span>
                        </h1>
                        <p className="text-gray-800 text-base md:text-lg font-medium mb-8">
                            Cars, bikes & scooties — instant booking, verified fleet, transparent pricing.
                        </p>

                        {/* Search Box */}
                        <div className="bg-white rounded-xl shadow-lg p-3 flex flex-col sm:flex-row items-stretch gap-3">
                            <div className="flex-1 relative">
                                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 text-base select-none pointer-events-none">
                                    🔍
                                </span>
                                <input
                                    type="text"
                                    placeholder="Search city, pincode, brand or model..."
                                    value={search}
                                    onChange={e => setSearch(e.target.value)}
                                    onKeyDown={handleKeyDown}
                                    className="w-full pl-10 pr-4 py-3 rounded-lg border border-gray-200 text-gray-900 text-sm font-medium placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-yellow-400 transition-all"
                                />
                            </div>
                            <Link
                                to={searchHref}
                                className="shrink-0 bg-yellow-400 hover:bg-yellow-500 text-gray-900 font-bold px-7 py-3 rounded-lg text-sm transition-colors text-center whitespace-nowrap"
                            >
                                Find My Ride →
                            </Link>
                        </div>

                        {/* Trust badges */}
                        <div className="flex flex-wrap items-center justify-center gap-4 mt-5 text-xs font-semibold text-gray-800">
                            <span className="flex items-center gap-1.5">
                                <span className="text-gray-900 font-black">✓</span> Free Cancellation
                            </span>
                            <span className="w-px h-3 bg-gray-700/30" />
                            <span className="flex items-center gap-1.5">
                                <span className="text-gray-900 font-black">✓</span> No Hidden Fees
                            </span>
                            <span className="w-px h-3 bg-gray-700/30" />
                            <span className="flex items-center gap-1.5">
                                <span className="text-gray-900 font-black">✓</span> 24/7 Support
                            </span>
                            <span className="w-px h-3 bg-gray-700/30" />
                            <span className="flex items-center gap-1.5">
                                <span className="text-gray-900 font-black">✓</span> Verified Owners
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Category Chips */}
            <div className="border-b border-gray-200 bg-white">
                <div className="site-container">
                    <div className="flex items-center gap-2 py-4 overflow-x-auto scrollbar-none">
                        {[
                            { emoji: '🚗', label: 'Cars' },
                            { emoji: '🏍️', label: 'Bikes' },
                            { emoji: '🛵', label: 'Scooties' },
                            { emoji: '🚐', label: 'SUVs' },
                            { emoji: '⚡', label: 'EVs' },
                            { emoji: '🏕️', label: 'Adventure' },
                        ].map(cat => (
                            <Link
                                key={cat.label}
                                to={`/vehicles?type=${cat.label.toLowerCase()}`}
                                className="flex items-center gap-2 px-4 py-2 rounded-full border border-gray-200 text-gray-700 text-sm font-semibold whitespace-nowrap hover:border-yellow-400 hover:text-yellow-700 hover:bg-yellow-50 transition-all shrink-0"
                            >
                                <span>{cat.emoji}</span> {cat.label}
                            </Link>
                        ))}
                    </div>
                </div>
            </div>
        </section>
    );
};

export default Hero;
