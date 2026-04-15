import { Link } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { vehicleAPI } from '../api/services';
import VehicleCard from '../components/VehicleCard';
import { SkeletonCard } from '../components/Loader';
import Hero from '../components/home/Hero';
import Stats from '../components/home/Stats';
import Process from '../components/home/Process';

const WHY = [
    { icon: '🛡️', title: 'Verified Fleet', desc: 'Every vehicle is inspected & owner-verified before listing.' },
    { icon: '💰', title: 'Best Price', desc: 'Transparent pricing with no hidden fees. Ever.' },
    { icon: '⚡', title: 'Instant Booking', desc: 'Book in seconds. Confirmation is immediate.' },
    { icon: '🌍', title: '450+ Cities', desc: 'Available across major cities and growing every day.' },
    { icon: '📞', title: '24/7 Support', desc: 'Our support team is always just a call away.' },
    { icon: '🔄', title: 'Easy Cancellation', desc: 'Plans changed? Cancel with zero hassle.' },
];

const HomePage = () => {
    const [search, setSearch] = useState('');
    const [vehicles, setVehicles] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        vehicleAPI.getAll({ limit: 6, sortBy: 'averageRating', order: 'desc' })
            .then(r => setVehicles(r.data?.data || []))
            .catch(() => setVehicles([]))
            .finally(() => setLoading(false));
    }, []);

    const searchHref = `/vehicles${search ? `?search=${encodeURIComponent(search)}` : ''}`;

    return (
        <div className="bg-white">

            {/* 1. Hero + Search */}
            <Hero search={search} setSearch={setSearch} searchHref={searchHref} />

            {/* 2. Stats Bar */}
            <Stats />

            {/* 3. Featured Vehicles */}
            <section className="section border-b border-gray-200">
                <div className="site-container">
                    {/* Section header */}
                    <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
                        <div>
                            <p className="section-subtitle">Top Picks</p>
                            <h2 className="section-title">Most popular rides</h2>
                        </div>
                        <Link
                            to="/vehicles"
                            className="shrink-0 text-sm font-bold text-yellow-600 hover:text-yellow-700 flex items-center gap-1 transition-colors"
                        >
                            View all vehicles →
                        </Link>
                    </div>

                    {/* Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                        {loading
                            ? Array(6).fill(0).map((_, i) => <SkeletonCard key={i} />)
                            : vehicles.map((v, i) => <VehicleCard key={v._id} vehicle={v} index={i} />)
                        }
                    </div>

                    {vehicles.length === 0 && !loading && (
                        <div className="text-center py-16">
                            <p className="text-4xl mb-3">🚗</p>
                            <p className="text-gray-500 font-medium">No vehicles found. Check back soon!</p>
                        </div>
                    )}
                </div>
            </section>

            {/* 4. How It Works */}
            <Process />

            {/* 5. Why Choose Us */}
            <section className="section border-b border-gray-200 bg-gray-50">
                <div className="site-container">
                    <div className="text-center mb-10">
                        <p className="section-subtitle">Why PicknDrop</p>
                        <h2 className="section-title">The smarter way to rent</h2>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                        {WHY.map(item => (
                            <div key={item.title} className="flex gap-4 p-5 bg-white rounded-xl border border-gray-200 hover:border-yellow-300 hover:shadow-sm transition-all">
                                <div className="w-11 h-11 rounded-xl bg-yellow-50 flex items-center justify-center text-2xl shrink-0">
                                    {item.icon}
                                </div>
                                <div>
                                    <h3 className="font-bold text-gray-900 text-sm mb-1">{item.title}</h3>
                                    <p className="text-gray-500 text-sm leading-relaxed">{item.desc}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* 6. Become a Partner CTA */}
            <section className="section bg-yellow-400">
                <div className="site-container">
                    <div className="flex flex-col lg:flex-row items-center justify-between gap-8">
                        <div className="max-w-xl text-center lg:text-left">
                            <p className="text-yellow-800 text-xs font-black uppercase tracking-widest mb-2">List Your Vehicle</p>
                            <h2 className="text-2xl md:text-3xl font-black text-gray-900 leading-tight">
                                Turn your vehicle into extra income
                            </h2>
                            <p className="text-gray-800 text-sm mt-3">
                                Join 2,000+ partners. We handle payments & support. You just earn.
                            </p>
                        </div>
                        <div className="flex flex-col sm:flex-row gap-3 shrink-0">
                            <Link
                                to="/register?role=renter"
                                className="bg-gray-900 hover:bg-gray-800 text-white font-bold px-8 py-3.5 rounded-lg text-sm transition-colors text-center"
                            >
                                Start Hosting
                            </Link>
                            <Link
                                to="/how-it-works"
                                className="bg-white hover:bg-gray-50 text-gray-900 font-semibold px-8 py-3.5 rounded-lg text-sm border border-gray-900/10 transition-colors text-center"
                            >
                                Learn More
                            </Link>
                        </div>
                    </div>
                </div>
            </section>

            {/* 7. Footer */}
            <footer className="bg-gray-900 text-white pt-12 pb-8">
                <div className="site-container">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 mb-10">
                        {/* Brand */}
                        <div>
                            <div className="flex items-center gap-2 mb-3">
                                <div className="w-8 h-8 bg-yellow-400 rounded-lg flex items-center justify-center">
                                    <span className="text-gray-900 text-xs font-black">PD</span>
                                </div>
                                <span className="text-base font-black tracking-tight">
                                    Pick<span className="text-yellow-400">n</span>Drop
                                </span>
                            </div>
                            <p className="text-xs text-gray-400 leading-relaxed max-w-45">
                                Connecting vehicle owners with renters across 450+ Indian cities.
                            </p>
                            <div className="mt-4 space-y-1.5 text-xs text-gray-400 font-medium">
                                <p>Customer Service: +91 7842432439</p>
                                <p>Admin: goudprashanth691@gmail.com</p>
                            </div>
                            <div className="mt-4 flex items-center gap-3">
                                <a
                                    href="https://www.linkedin.com/in/prashanth-goud-372485294/"
                                    target="_blank"
                                    rel="noreferrer"
                                    aria-label="LinkedIn"
                                    className="w-8 h-8 rounded-lg border border-gray-700 text-gray-300 hover:text-yellow-400 hover:border-yellow-400 flex items-center justify-center transition-colors"
                                >
                                    <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
                                        <path d="M6.94 8.5H3.56V20h3.38V8.5zM5.25 7.06a1.96 1.96 0 1 0 0-3.92 1.96 1.96 0 0 0 0 3.92zM20.44 13.43c0-3.06-1.64-4.48-3.82-4.48-1.76 0-2.55.97-2.99 1.65V8.5h-3.38c.04 1.39 0 11.5 0 11.5h3.38v-6.42c0-.34.02-.68.12-.92.27-.68.88-1.38 1.9-1.38 1.34 0 1.88 1.02 1.88 2.52V20H20.9v-6.57h-.46z" />
                                    </svg>
                                </a>
                                <a
                                    href="https://instagram.com/"
                                    target="_blank"
                                    rel="noreferrer"
                                    aria-label="Instagram"
                                    className="w-8 h-8 rounded-lg border border-gray-700 text-gray-300 hover:text-yellow-400 hover:border-yellow-400 flex items-center justify-center transition-colors"
                                >
                                    <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
                                        <path d="M7.75 2h8.5A5.75 5.75 0 0 1 22 7.75v8.5A5.75 5.75 0 0 1 16.25 22h-8.5A5.75 5.75 0 0 1 2 16.25v-8.5A5.75 5.75 0 0 1 7.75 2zm0 1.8A3.95 3.95 0 0 0 3.8 7.75v8.5a3.95 3.95 0 0 0 3.95 3.95h8.5a3.95 3.95 0 0 0 3.95-3.95v-8.5a3.95 3.95 0 0 0-3.95-3.95h-8.5z" />
                                        <path d="M12 7.6A4.4 4.4 0 1 1 7.6 12 4.4 4.4 0 0 1 12 7.6zm0 1.8A2.6 2.6 0 1 0 14.6 12 2.6 2.6 0 0 0 12 9.4zM17.2 6.7a1.1 1.1 0 1 1-1.1 1.1 1.1 1.1 0 0 1 1.1-1.1z" />
                                    </svg>
                                </a>
                                <a
                                    href="mailto:hello.picknddrop@gmail.com"
                                    aria-label="Email"
                                    className="w-8 h-8 rounded-lg border border-gray-700 text-gray-300 hover:text-yellow-400 hover:border-yellow-400 flex items-center justify-center transition-colors"
                                >
                                    <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
                                        <path d="M3 5h18a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zm17 2.24-7.47 5.6a1 1 0 0 1-1.06 0L4 7.24V17h16V7.24zM5.67 7 12 11.75 18.33 7H5.67z" />
                                    </svg>
                                </a>
                                <a
                                    href="tel:+917842432439"
                                    aria-label="Phone"
                                    className="w-8 h-8 rounded-lg border border-gray-700 text-gray-300 hover:text-yellow-400 hover:border-yellow-400 flex items-center justify-center transition-colors"
                                >
                                    <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
                                        <path d="M6.62 10.79a15.05 15.05 0 0 0 6.59 6.59l2.2-2.2a1 1 0 0 1 1.01-.24 11.2 11.2 0 0 0 3.52.56 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17.94 17.94 0 0 1 3 4a1 1 0 0 1 1-1h3.34a1 1 0 0 1 1 1 11.2 11.2 0 0 0 .56 3.52 1 1 0 0 1-.24 1.01l-2.04 2.26z" />
                                    </svg>
                                </a>
                            </div>
                        </div>

                        {/* Company */}
                        <div>
                            <p className="text-xs font-black uppercase tracking-widest text-gray-500 mb-4">Company</p>
                            <ul className="space-y-2.5">
                                {[
                                    { label: 'About Us', to: '/about' },
                                    { label: 'How It Works', to: '/how-it-works' },
                                    { label: 'Browse Vehicles', to: '/vehicles' },
                                ].map(({ label, to }) => (
                                    <li key={label}>
                                        <Link to={to} className="text-xs text-gray-400 hover:text-yellow-400 transition-colors font-medium">{label}</Link>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        {/* For Partners */}
                        <div>
                            <p className="text-xs font-black uppercase tracking-widest text-gray-500 mb-4">For Partners</p>
                            <ul className="space-y-2.5">
                                {[
                                    { label: 'List Your Vehicle', to: '/register?role=renter' },
                                    { label: 'Renter Dashboard', to: '/renter' },
                                    { label: 'Earnings Tracker', to: '/renter/earnings' },
                                ].map(({ label, to }) => (
                                    <li key={label}>
                                        <Link to={to} className="text-xs text-gray-400 hover:text-yellow-400 transition-colors font-medium">{label}</Link>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        {/* Trust */}
                        <div>
                            <p className="text-xs font-black uppercase tracking-widest text-gray-500 mb-4">Why PicknDrop</p>
                            <ul className="space-y-2.5 text-xs text-gray-400 font-medium">
                                {['✓ KYC-Verified Owners', '✓ Razorpay Secure Pay', '✓ Free Cancellation', '✓ 24/7 Support'].map(t => (
                                    <li key={t}>{t}</li>
                                ))}
                            </ul>
                        </div>
                    </div>
                    <div className="border-t border-gray-800 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
                        <p className="text-xs text-gray-500 font-medium">© 2026 PicknDrop. All rights reserved.</p>
                        <div className="flex items-center gap-5">
                            <a href="#" className="text-xs text-gray-500 hover:text-yellow-400 transition-colors font-medium">Privacy</a>
                            <a href="#" className="text-xs text-gray-500 hover:text-yellow-400 transition-colors font-medium">Terms</a>
                            <a href="tel:+917842432439" className="text-xs text-gray-500 hover:text-yellow-400 transition-colors font-medium">Support: 7842432439</a>
                        </div>
                    </div>
                </div>
            </footer>

        </div>
    );
};

export default HomePage;
