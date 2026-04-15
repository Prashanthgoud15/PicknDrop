const STEPS = [
    { num: '01', icon: '🔍', title: 'Search & Filter', desc: 'Browse thousands of verified vehicles in your city. Filter by type, price, and availability.' },
    { num: '02', icon: '📅', title: 'Pick Your Dates', desc: 'Choose your pickup and return dates. Instant availability confirmation.' },
    { num: '03', icon: '💳', title: 'Pay Securely', desc: 'Razorpay-powered payments. UPI, cards, net banking — all accepted.' },
    { num: '04', icon: '🚗', title: 'Drive Away', desc: 'Meet the owner, collect the keys, and hit the road. It\'s that simple.' },
];

const Process = () => (
    <section className="section bg-white border-b border-gray-200">
        <div className="site-container">
            {/* Header */}
            <div className="text-center mb-10">
                <p className="section-subtitle">How It Works</p>
                <h2 className="section-title">Ready to ride in 4 easy steps</h2>
            </div>

            {/* Steps */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {STEPS.map((s, i) => (
                    <div
                        key={s.num}
                        className="relative flex flex-col bg-white border border-gray-200 rounded-xl p-6 hover:border-yellow-400 hover:shadow-md transition-all group"
                    >
                        {/* Number */}
                        <span className="text-4xl font-black text-gray-100 group-hover:text-yellow-100 transition-colors absolute top-4 right-5 select-none">
                            {s.num}
                        </span>
                        {/* Icon */}
                        <div className="w-12 h-12 bg-yellow-50 rounded-xl flex items-center justify-center text-2xl mb-4 group-hover:bg-yellow-100 transition-colors">
                            {s.icon}
                        </div>
                        <h3 className="text-base font-bold text-gray-900 mb-2">{s.title}</h3>
                        <p className="text-sm text-gray-500 leading-relaxed">{s.desc}</p>
                    </div>
                ))}
            </div>
        </div>
    </section>
);

export default Process;
