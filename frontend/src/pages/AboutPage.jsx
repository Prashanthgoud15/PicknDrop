import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';

const fadeUp = (delay = 0) => ({
    initial: { opacity: 0, y: 24 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true },
    transition: { duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] },
});

const HIGHLIGHTS = [
    { icon: '✓', title: 'KYC-Verified Owners', desc: 'Identity checks before trust-sensitive actions.' },
    { icon: '🔒', title: 'Secure Razorpay Payments', desc: 'Verified payments with signature validation.' },
    { icon: '₹', title: 'Transparent Pricing', desc: 'No surprise charges during booking flow.' },
    { icon: '📞', title: 'Direct Customer Support', desc: 'Talk to support quickly when needed.' },
];

const FOUNDER = {
    name: 'G. Prashanth Goud',
    role: 'Founder & Developer',
    emoji: '👨‍💻',
    color: 'from-yellow-400 to-yellow-500',
    bio: 'I built PicknDrop after observing that in India, there was no single reliable platform for all vehicle rentals. My goal is simple: make renting transparent, affordable, and trustworthy for everyone.',
};

const VALUES = [
    { icon: '🤝', title: 'Trust First', desc: 'Every owner is KYC-verified. Every vehicle is inspected. Trust is our product.' },
    { icon: '♻️', title: 'Sustainable Travel', desc: 'Shared vehicles mean fewer cars on the road. We\'re building a cleaner future.' },
    { icon: '💡', title: 'Innovation', desc: 'Cutting-edge tech for real-time availability, secure payments, and instant booking.' },
    { icon: '🌍', title: 'Community', desc: 'We empower local owners to earn and local renters to explore — together.' },
];

const AboutPage = () => (
    <div className="bg-white min-h-screen">

        {/* ── Hero ─────────────────────────────────── */}
        <section className="bg-yellow-400 pt-24 pb-16">
            <div className="site-container">
                <motion.div {...fadeUp()} className="max-w-3xl">
                    <p className="text-yellow-800 text-xs font-black uppercase tracking-widest mb-3">Our Story</p>
                    <h1 className="text-4xl md:text-6xl font-black text-gray-900 leading-tight mb-5">
                        We believe every journey<br />
                        <span className="text-white">deserves the right ride.</span>
                    </h1>
                    <p className="text-gray-800 text-base md:text-lg font-medium max-w-xl leading-relaxed">
                        PicknDrop was born out of a simple frustration — renting a vehicle was too complicated,
                        too expensive, and too opaque. We set out to fix that.
                    </p>
                </motion.div>
            </div>
        </section>

        {/* ── Trust Highlights ─────────────────────── */}
        <section className="border-b border-gray-200">
            <div className="site-container py-10">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
                    {HIGHLIGHTS.map(({ icon, title, desc }, i) => (
                        <motion.div key={title} {...fadeUp(i * 0.07)} className="text-center bg-white rounded-2xl border border-gray-200 p-4">
                            <p className="text-2xl md:text-3xl font-black text-gray-900">{icon}</p>
                            <p className="text-sm text-gray-800 font-bold mt-2">{title}</p>
                            <p className="text-xs text-gray-500 font-medium mt-1 leading-relaxed">{desc}</p>
                        </motion.div>
                    ))}
                </div>
            </div>
        </section>

        {/* ── Mission ──────────────────────────────── */}
        <section className="section border-b border-gray-200">
            <div className="site-container">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
                    <motion.div {...fadeUp()}>
                        <p className="section-subtitle">Our Mission</p>
                        <h2 className="section-title mb-5">Democratising vehicle access for every Indian</h2>
                        <p className="text-gray-600 leading-relaxed mb-4">
                            In India, millions of vehicles sit idle while millions of people struggle to access affordable,
                            reliable transport. PicknDrop bridges that gap — creating a peer-to-peer marketplace where
                            vehicle owners earn passively and renters get trusted, affordable rides.
                        </p>
                        <p className="text-gray-600 leading-relaxed">
                            From a weekend getaway to a daily commute, we make it effortless to find the perfect vehicle
                            — bikes, scooties, cars and SUVs — right in your neighbourhood.
                        </p>
                        <Link to="/vehicles"
                            className="inline-flex items-center gap-2 mt-7 bg-yellow-400 hover:bg-yellow-500 text-gray-900 font-bold px-6 py-3 rounded-xl text-sm transition-all shadow-sm">
                            Browse Vehicles →
                        </Link>
                    </motion.div>

                    {/* Visual */}
                    <motion.div {...fadeUp(0.15)} className="relative">
                        <div className="bg-yellow-50 rounded-3xl p-8 border border-yellow-200">
                            <div className="grid grid-cols-2 gap-4">
                                {[
                                    { emoji: '🚗', label: 'Cars', count: '800+' },
                                    { emoji: '🏍️', label: 'Bikes', count: '1,200+' },
                                    { emoji: '🛵', label: 'Scooties', count: '600+' },
                                    { emoji: '🚐', label: 'SUVs', count: '400+' },
                                ].map(({ emoji, label, count }) => (
                                    <div key={label} className="bg-white rounded-2xl p-5 text-center border border-yellow-100 shadow-sm hover:shadow-md transition-all">
                                        <div className="text-4xl mb-2">{emoji}</div>
                                        <p className="font-black text-gray-900 text-lg">{count}</p>
                                        <p className="text-xs font-bold text-gray-400 uppercase tracking-wide">{label}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                        {/* Floating card */}
                        <div className="absolute -bottom-5 -right-5 bg-gray-900 text-white rounded-2xl px-5 py-3 shadow-xl text-sm font-bold">
                            ⭐ 4.9 avg. rating
                        </div>
                    </motion.div>
                </div>
            </div>
        </section>

        {/* ── Values ───────────────────────────────── */}
        <section className="section bg-gray-50 border-b border-gray-200">
            <div className="site-container">
                <motion.div {...fadeUp()} className="text-center mb-10">
                    <p className="section-subtitle">What We Stand For</p>
                    <h2 className="section-title">Our core values</h2>
                </motion.div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                    {VALUES.map(({ icon, title, desc }, i) => (
                        <motion.div key={title} {...fadeUp(i * 0.08)}
                            className="bg-white rounded-2xl border border-gray-200 p-6 hover:border-yellow-400 hover:shadow-md transition-all group">
                            <div className="w-12 h-12 bg-yellow-50 group-hover:bg-yellow-100 rounded-xl flex items-center justify-center text-2xl mb-4 transition-colors">
                                {icon}
                            </div>
                            <h3 className="font-bold text-gray-900 text-base mb-2">{title}</h3>
                            <p className="text-sm text-gray-500 leading-relaxed">{desc}</p>
                        </motion.div>
                    ))}
                </div>
            </div>
        </section>

        {/* ── Team ─────────────────────────────────── */}
        <section className="section border-b border-gray-200">
            <div className="site-container">
                <motion.div {...fadeUp()} className="text-center mb-10">
                    <p className="section-subtitle">The People</p>
                    <h2 className="section-title">Built by the founder</h2>
                </motion.div>
                <div className="max-w-md mx-auto">
                    <motion.div {...fadeUp()}
                        className="bg-white rounded-2xl border border-gray-200 overflow-hidden hover:shadow-lg transition-all group">
                        <div className={`bg-linear-to-br ${FOUNDER.color} h-28 flex items-center justify-center text-6xl group-hover:scale-105 transition-transform`}>
                            {FOUNDER.emoji}
                        </div>
                        <div className="p-5">
                            <p className="font-black text-gray-900 text-base">{FOUNDER.name}</p>
                            <p className="text-xs font-bold text-yellow-600 uppercase tracking-wide mb-2">{FOUNDER.role}</p>
                            <p className="text-xs text-gray-500 leading-relaxed">{FOUNDER.bio}</p>
                        </div>
                    </motion.div>
                </div>
            </div>
        </section>

        {/* ── CTA ──────────────────────────────────── */}
        <section className="section bg-yellow-400">
            <div className="site-container">
                <div className="flex flex-col lg:flex-row items-center justify-between gap-8">
                    <motion.div {...fadeUp()} className="max-w-xl text-center lg:text-left">
                        <h2 className="text-2xl md:text-3xl font-black text-gray-900 leading-tight">
                            Ready to hit the road?
                        </h2>
                        <p className="text-gray-800 text-sm mt-2">
                            Browse verified vehicles in your city and book in under 60 seconds.
                        </p>
                    </motion.div>
                    <motion.div {...fadeUp(0.1)} className="flex flex-col sm:flex-row gap-3 shrink-0">
                        <Link to="/vehicles"
                            className="bg-gray-900 hover:bg-gray-800 text-white font-bold px-8 py-3.5 rounded-xl text-sm transition-all text-center">
                            Find a Vehicle
                        </Link>
                        <Link to="/how-it-works"
                            className="bg-white hover:bg-gray-50 text-gray-900 font-semibold px-8 py-3.5 rounded-xl text-sm border border-gray-900/10 transition-all text-center">
                            How It Works →
                        </Link>
                    </motion.div>
                </div>
            </div>
        </section>

        {/* ── Footer ───────────────────────────────── */}
        <footer className="bg-gray-900 text-white py-10">
            <div className="site-container">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
                    <div>
                        <div className="flex items-center gap-2 mb-2">
                            <div className="w-7 h-7 bg-yellow-400 rounded-lg flex items-center justify-center">
                                <span className="text-gray-900 text-[9px] font-black">PD</span>
                            </div>
                            <span className="text-base font-black tracking-tight">
                                Pick<span className="text-yellow-400">n</span>Drop
                            </span>
                        </div>
                        <p className="text-xs text-gray-400 font-medium">© 2026 PicknDrop. All rights reserved.</p>
                    </div>

                    <div className="text-xs text-gray-400 font-medium space-y-1">
                        <p>Customer Service: +91 7842432439</p>
                        <p>Admin: goudprashanth691@gmail.com</p>
                        <div className="pt-2 flex items-center gap-3">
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

                    <div className="flex md:justify-end items-center gap-5">
                        <Link to="/about" className="text-xs text-gray-400 hover:text-yellow-400 transition-colors font-medium">About</Link>
                        <Link to="/how-it-works" className="text-xs text-gray-400 hover:text-yellow-400 transition-colors font-medium">How It Works</Link>
                        <a href="tel:+917842432439" className="text-xs text-gray-400 hover:text-yellow-400 transition-colors font-medium">Support: 7842432439</a>
                    </div>
                </div>
            </div>
        </footer>
    </div>
);

export default AboutPage;
