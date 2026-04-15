import { Outlet } from 'react-router-dom';
import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import Sidebar from '../../components/Sidebar';
import { useAuth } from '../../context/AuthContext';

const DashboardLayout = () => {
    const [drawerOpen, setDrawerOpen] = useState(false);
    const { user } = useAuth();

    return (
        <div className="flex min-h-screen bg-slate-50">

            {/* Desktop Sidebar */}
            <div className="hidden lg:block w-72 h-screen sticky top-0">
                <Sidebar />
            </div>

            {/* Mobile Drawer */}
            <AnimatePresence>
                {drawerOpen && (
                    <>
                        <motion.div
                            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                            className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[60]"
                            onClick={() => setDrawerOpen(false)}
                        />
                        <motion.div
                            initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }}
                            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                            className="fixed inset-y-0 left-0 z-[70] w-[300px]"
                        >
                            <Sidebar onClose={() => setDrawerOpen(false)} />
                        </motion.div>
                    </>
                )}
            </AnimatePresence>

            {/* Main Content */}
            <main className="flex-1 min-w-0">
                {/* Mobile Header */}
                <header className="lg:hidden flex items-center justify-between p-4 bg-white border-b border-slate-200 sticky top-0 z-50">
                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => setDrawerOpen(true)}
                            className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center text-slate-800 border border-slate-200"
                        >
                            <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2.5">
                                <path d="M4 6h16M4 12h16M4 18h16" />
                            </svg>
                        </button>
                        <span className="font-black text-slate-900 tracking-tight">
                            Pick<span className="text-emerald-500">nd</span>Drop
                        </span>
                    </div>

                    <div className="w-10 h-10 rounded-xl bg-emerald-500 flex items-center justify-center text-white font-black overflow-hidden border-2 border-white shadow-sm">
                        {user?.profileImage ? (
                            <img src={user.profileImage} alt="" className="w-full h-full object-cover" />
                        ) : (
                            user?.name?.[0]?.toUpperCase()
                        )}
                    </div>
                </header>

                <div className="p-6 lg:p-10 max-w-7xl mx-auto">
                    <Outlet />
                </div>
            </main>
        </div>
    );
};

export default DashboardLayout;
