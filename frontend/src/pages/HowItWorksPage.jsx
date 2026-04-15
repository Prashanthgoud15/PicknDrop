import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';

const fadeUp = (delay = 0) => ({
    initial: { opacity: 0, y: 24 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true },
    transition: { duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] },
});

/* ─── Buyer Steps ───────────────────────────── */
const BUYER_STEPS = [
    {
        num: '01', icon: '🔍', title: 'Search & Discover',
        desc: 'Browse hundreds of verified vehicles — cars, bikes, scooties, and SUVs — available near you. Filter by city, type, price, and date.',
        tip: 'Use the category chips on the homepage to jump straight to your vehicle type.',
    },
    {
        num: '02', icon: '📅', title: 'Pick Your Dates',
        desc: 'Select your pickup and return dates. The calendar shows real-time availability so you never get surprised. Same-day bookings supported.',
        tip: 'Booking for a full day? You pay the daily rate — the most affordable option.',
    },
    {
        num: '03', icon: '🔐', title: 'Secure Checkout',
        desc: 'Pay via Razorpay — UPI, cards, net banking, or wallets. All transactions are encrypted and protected. Funds are held safely until pickup.',
        tip: 'You get a full booking confirmation on email immediately after payment.',
    },
    {
        num: '04', icon: '🤝', title: 'Meet & Drive',
        desc: 'Coordinate with the owner at the pickup location. Do a quick vehicle inspection, hand over your ID, get the keys — and drive off!',
        tip: 'The owner\'s contact details are shared in your booking confirmation.',
    },
    {
        num: '05', icon: '⭐', title: 'Return & Review',
        desc: 'Return the vehicle at the agreed time and location. Leave an honest review to help the community.',
        tip: 'Late returns incur a fine — always return on time to keep costs low.',
    },
];

/* ─── Renter Steps ──────────────────────────── */
const RENTER_STEPS = [
    {
        num: '01', icon: '📝', title: 'Register & Verify',
        desc: 'Create a renter account and complete KYC verification. Upload your Aadhaar and vehicle RC — takes under 5 minutes.',
    },
    {
        num: '02', icon: '🚗', title: 'List Your Vehicle',
        desc: 'Add your vehicle details, upload photos, set your daily/hourly rate, and define your location. Go live instantly.',
    },
    {
        num: '03', icon: '📋', title: 'Manage Requests',
        desc: 'Receive booking requests from buyers. Review, approve, or reject each request from your renter dashboard.',
    },
    {
        num: '04', icon: '💰', title: 'Earn & Track',
        desc: 'Payments are released to you after the trip is complete. Track all earnings and bookings from your dashboard.',
    },
];

/* ─── FAQ ───────────────────────────────────── */
const FAQ = [
    { q: 'What documents do I need to book?', a: 'A valid driver\'s license and a government-issued ID (Aadhaar or passport). Some vehicles may require an international permit for foreign nationals.' },
    { q: 'Is there a security deposit?', a: 'Some vehicle owners may request a security deposit. This is clearly shown on the vehicle listing before you book.' },
    { q: 'What if I return the vehicle late?', a: 'A late fine is automatically calculated based on the daily rate × number of extra hours. Return on time to avoid extra charges.' },
    { q: 'Can I cancel my booking?', a: 'Yes! Free cancellation is available before the trip starts. Cancel from My Bookings page. Refund timelines depend on the cancellation policy shown at booking.' },
    { q: 'What if the vehicle breaks down?', a: 'Contact the owner immediately and reach out to our 24/7 support. We\'ll arrange assistance and mediate if needed.' },
    { q: 'How do owners get paid?', a: 'Earnings are credited to the owner\'s registered bank account after each trip is completed, typically within 2-3 business days.' },
];

/* ─── FAQ item ──────────────────────────────── */
const FAQItem = ({ q, a, index }) => {
    return (
        <motion.details {...fadeUp(index * 0.05)}
            className="group border border-gray-200 rounded-2xl overflow-hidden bg-white hover:border-yellow-300 transition-all">
            <summary className="flex items-center justify-between gap-4 p-5 cursor-pointer list-none font-bold text-gray-900 text-sm">
                {q}
                <span className="text-xl text-gray-400 group-open:rotate-45 transition-transform shrink-0">+</span>
            </summary>
            <div className="px-5 pb-5 text-sm text-gray-500 leading-relaxed border-t border-gray-100 pt-4">
                {a}
            </div>
        </motion.details>
    );
};

const HowItWorksPage = () => (
    <div className="bg-white min-h-screen">

        {/* ── Hero ─────────────────────────────────── */}
        <section className="bg-yellow-400 pt-24 pb-16">
            <div className="site-container">
                <motion.div {...fadeUp()} className="max-w-3xl">
                    <p className="text-yellow-800 text-xs font-black uppercase tracking-widest mb-3">Simple & Transparent</p>
                    <h1 className="text-4xl md:text-6xl font-black text-gray-900 leading-tight mb-5">
                        Ready to ride in<br />
                        <span className="text-white">4 easy steps.</span>
                    </h1>
                    <p className="text-gray-800 text-base md:text-lg font-medium max-w-xl leading-relaxed">
                        PicknDrop makes vehicle rental effortless — whether you're renting or listing your vehicle.
                        Here's exactly how it works.
                    </p>
                </motion.div>

                {/* Quick switch tabs */}
                <div className="flex gap-3 mt-8">
                    <a href="#for-renters"
                        className="bg-gray-900 text-white font-bold px-6 py-2.5 rounded-xl text-sm hover:bg-gray-800 transition-all">
                        For Renters (Buyers)
                    </a>
                    <a href="#list-vehicle"
                        className="bg-white text-gray-900 font-bold px-6 py-2.5 rounded-xl text-sm hover:bg-gray-50 transition-all border border-gray-900/10">
                        List Your Vehicle
                    </a>
                </div>
            </div>
        </section>

        {/* ── For Renters (Buyers) ─────────────────── */}
        <section id="for-renters" className="section border-b border-gray-200">
            <div className="site-container">
                <motion.div {...fadeUp()} className="text-center mb-12">
                    <p className="section-subtitle">For Renters</p>
                    <h2 className="section-title">Book a vehicle in minutes</h2>
                </motion.div>

                <div className="relative">
                    {/* Connecting line */}
                    <div className="hidden lg:block absolute top-10 left-[10%] right-[10%] h-0.5 bg-linear-to-r from-yellow-200 via-yellow-400 to-yellow-200 z-0" />

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6 relative z-10">
                        {BUYER_STEPS.map((step, i) => (
                            <motion.div key={step.num} {...fadeUp(i * 0.07)}
                                className="flex flex-col bg-white border border-gray-200 rounded-2xl p-5 hover:border-yellow-400 hover:shadow-md transition-all group relative">
                                {/* Number badge */}
                                <div className="w-9 h-9 rounded-xl bg-yellow-400 group-hover:bg-yellow-500 transition-colors flex items-center justify-center text-gray-900 font-black text-xs mb-4">
                                    {step.num}
                                </div>
                                <div className="text-3xl mb-3">{step.icon}</div>
                                <h3 className="font-bold text-gray-900 text-sm mb-2">{step.title}</h3>
                                <p className="text-xs text-gray-500 leading-relaxed flex-1">{step.desc}</p>
                                {step.tip && (
                                    <div className="mt-3 bg-yellow-50 rounded-xl p-2.5 text-xs text-yellow-800 font-medium border border-yellow-100">
                                        💡 {step.tip}
                                    </div>
                                )}
                            </motion.div>
                        ))}
                    </div>
                </div>

                <motion.div {...fadeUp(0.3)} className="text-center mt-10">
                    <Link to="/vehicles"
                        className="inline-flex items-center gap-2 bg-yellow-400 hover:bg-yellow-500 text-gray-900 font-bold px-8 py-3.5 rounded-xl text-sm transition-all shadow-sm">
                        Find My Vehicle →
                    </Link>
                </motion.div>
            </div>
        </section>

        {/* ── List Your Vehicle ────────────────────── */}
        <section id="list-vehicle" className="section bg-gray-50 border-b border-gray-200">
            <div className="site-container">
                <motion.div {...fadeUp()} className="text-center mb-12">
                    <p className="section-subtitle">For Vehicle Owners</p>
                    <h2 className="section-title">List your vehicle & start earning</h2>
                </motion.div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                    {RENTER_STEPS.map((step, i) => (
                        <motion.div key={step.num} {...fadeUp(i * 0.08)}
                            className="bg-white rounded-2xl border border-gray-200 p-6 hover:border-yellow-400 hover:shadow-md transition-all group">
                            <div className="flex items-center gap-3 mb-4">
                                <div className="w-10 h-10 rounded-xl bg-gray-900 text-white flex items-center justify-center font-black text-sm group-hover:bg-yellow-400 group-hover:text-gray-900 transition-all">
                                    {step.num}
                                </div>
                                <div className="text-2xl">{step.icon}</div>
                            </div>
                            <h3 className="font-bold text-gray-900 text-base mb-2">{step.title}</h3>
                            <p className="text-sm text-gray-500 leading-relaxed">{step.desc}</p>
                        </motion.div>
                    ))}
                </div>

                <motion.div {...fadeUp(0.3)} className="text-center mt-10">
                    <Link to="/register?role=renter"
                        className="inline-flex items-center gap-2 bg-gray-900 hover:bg-gray-800 text-white font-bold px-8 py-3.5 rounded-xl text-sm transition-all shadow-sm">
                        Start Hosting →
                    </Link>
                </motion.div>
            </div>
        </section>

        {/* ── Trust & Safety ───────────────────────── */}
        <section className="section border-b border-gray-200">
            <div className="site-container">
                <motion.div {...fadeUp()} className="text-center mb-10">
                    <p className="section-subtitle">Safety First</p>
                    <h2 className="section-title">Built with trust at the core</h2>
                </motion.div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                    {[
                        { icon: '🛡️', title: 'KYC Verified Owners', desc: 'Every vehicle owner completes Aadhaar and document verification before listing.' },
                        { icon: '🔒', title: 'Secure Payments', desc: 'Razorpay-powered checkout with end-to-end encryption. Your card details are never stored.' },
                        { icon: '📞', title: '24/7 Support', desc: 'Something went wrong? Our support team is available around the clock to resolve issues.' },
                    ].map(({ icon, title, desc }, i) => (
                        <motion.div key={title} {...fadeUp(i * 0.1)}
                            className="flex gap-4 p-6 bg-white rounded-2xl border border-gray-200 hover:border-yellow-300 hover:shadow-sm transition-all">
                            <div className="w-12 h-12 bg-yellow-50 rounded-xl flex items-center justify-center text-2xl shrink-0">{icon}</div>
                            <div>
                                <h3 className="font-bold text-gray-900 text-sm mb-1">{title}</h3>
                                <p className="text-xs text-gray-500 leading-relaxed">{desc}</p>
                            </div>
                        </motion.div>
                    ))}
                </div>
            </div>
        </section>

        {/* ── FAQ ──────────────────────────────────── */}
        <section className="section bg-gray-50 border-b border-gray-200">
            <div className="site-container">
                <motion.div {...fadeUp()} className="text-center mb-10">
                    <p className="section-subtitle">Got Questions?</p>
                    <h2 className="section-title">Frequently asked questions</h2>
                </motion.div>
                <div className="max-w-2xl mx-auto space-y-3">
                    {FAQ.map((item, i) => <FAQItem key={i} {...item} index={i} />)}
                </div>
            </div>
        </section>

        {/* ── CTA ──────────────────────────────────── */}
        <section className="section bg-yellow-400">
            <div className="site-container">
                <div className="flex flex-col lg:flex-row items-center justify-between gap-8">
                    <motion.div {...fadeUp()} className="max-w-xl text-center lg:text-left">
                        <h2 className="text-2xl md:text-3xl font-black text-gray-900 leading-tight">
                            Still have questions?
                        </h2>
                        <p className="text-gray-800 text-sm mt-2">
                            Our support team is always available to guide you through your first booking.
                        </p>
                    </motion.div>
                    <motion.div {...fadeUp(0.1)} className="flex flex-col sm:flex-row gap-3 shrink-0">
                        <Link to="/vehicles"
                            className="bg-gray-900 hover:bg-gray-800 text-white font-bold px-8 py-3.5 rounded-xl text-sm transition-all text-center">
                            Browse Vehicles
                        </Link>
                        <Link to="/about"
                            className="bg-white hover:bg-gray-50 text-gray-900 font-semibold px-8 py-3.5 rounded-xl text-sm border border-gray-900/10 transition-all text-center">
                            About PicknDrop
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

export default HowItWorksPage;
