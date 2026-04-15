import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { Suspense, lazy } from 'react';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Navbar from './components/Navbar';
import Loader from './components/Loader';

// Lazy load pages
const HomePage = lazy(() => import('./pages/HomePage'));
const AuthPage = lazy(() => import('./pages/AuthPage'));
const AdminLoginPage = lazy(() => import('./pages/AdminLoginPage'));
const VehicleListingPage = lazy(() => import('./pages/VehicleListingPage'));
const VehicleDetailPage = lazy(() => import('./pages/VehicleDetailPage'));
const AboutPage = lazy(() => import('./pages/AboutPage'));
const HowItWorksPage = lazy(() => import('./pages/HowItWorksPage'));
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('./pages/ResetPasswordPage'));

// Dashboard layout
const DashboardLayout = lazy(() => import('./pages/dashboard/DashboardLayout'));
const BuyerDashboard = lazy(() => import('./pages/dashboard/BuyerDashboard'));
const RenterDashboard = lazy(() => import('./pages/dashboard/RenterDashboard'));
const AdminDashboard = lazy(() => import('./pages/dashboard/AdminDashboard'));

// Renter pages
const MyVehiclesPage = lazy(() => import('./pages/dashboard/renter/MyVehiclesPage'));
const AddVehiclePage = lazy(() => import('./pages/dashboard/renter/AddVehiclePage'));
const EditVehiclePage = lazy(() => import('./pages/dashboard/renter/EditVehiclePage'));
const KYCUploadPage = lazy(() => import('./pages/dashboard/renter/KYCUploadPage'));
const BookingRequestsPage = lazy(() => import('./pages/dashboard/renter/BookingRequestsPage'));
const EarningsPage = lazy(() => import('./pages/dashboard/renter/EarningsPage'));
const ProfilePage = lazy(() => import('./pages/dashboard/renter/ProfilePage'));
const RenterReviewsPage = lazy(() => import('./pages/dashboard/renter/RenterReviewsPage'));

// Admin pages
const ManageUsersPage = lazy(() => import('./pages/dashboard/admin/ManageUsersPage'));
const VehicleApprovalsPage = lazy(() => import('./pages/dashboard/admin/VehicleApprovalsPage'));
const AllBookingsPage = lazy(() => import('./pages/dashboard/admin/AllBookingsPage'));
const PaymentsPage = lazy(() => import('./pages/dashboard/admin/PaymentsPage'));
const PayoutsPage = lazy(() => import('./pages/dashboard/admin/PayoutsPage'));
const PlatformSettingsPage = lazy(() => import('./pages/dashboard/admin/PlatformSettingsPage'));

// Buyer pages
const MyBookingsPage = lazy(() => import('./pages/dashboard/buyer/MyBookingsPage'));
const WishlistPage = lazy(() => import('./pages/dashboard/buyer/WishlistPage'));
const BuyerProfilePage = lazy(() => import('./pages/dashboard/buyer/BuyerProfilePage'));
const BuyerKYCPage = lazy(() => import('./pages/dashboard/buyer/BuyerKYCPage'));



const App = () => {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              fontFamily: 'Poppins, sans-serif',
              fontSize: '14px',
              borderRadius: '12px',
              background: '#fff',
              color: '#0f172a',
              boxShadow: '0 8px 32px rgba(0,0,0,0.15)',
            },
            success: { iconTheme: { primary: '#22C55E', secondary: '#fff' } },
            error: { iconTheme: { primary: '#ef4444', secondary: '#fff' } },
            duration: 4000,
          }}
        />

        <Suspense fallback={<Loader fullScreen text="Loading..." />}>
          <Routes>
            {/* ─── PUBLIC ROUTES (with Navbar) ─────────────────── */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/vehicles" element={<VehicleListingPage />} />
              <Route path="/vehicles/:id" element={<VehicleDetailPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/how-it-works" element={<HowItWorksPage />} />
            </Route>

            {/* ─── AUTH ─────────────────────────────────────────── */}
            <Route path="/login" element={<AuthPage />} />
            <Route path="/register" element={<AuthPage />} />            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password/:token" element={<ResetPasswordPage />} />
            {/* ─── SECURE ADMIN LOGIN (separate isolated page) ──── */}
            <Route path="/admin-login" element={<AdminLoginPage />} />

            {/* ─── BUYER DASHBOARD ──────────────────────────────── */}
            <Route
              path="/buyer"
              element={
                <ProtectedRoute allowedRoles={['buyer']}>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<BuyerDashboard />} />
              <Route path="vehicles" element={<VehicleListingPage />} />
              <Route path="bookings" element={<MyBookingsPage />} />
              <Route path="wishlist" element={<WishlistPage />} />
              <Route path="profile" element={<BuyerProfilePage />} />
              <Route path="kyc" element={<BuyerKYCPage />} />
            </Route>

            {/* ─── RENTER DASHBOARD ─────────────────────────────── */}
            <Route
              path="/renter"
              element={
                <ProtectedRoute allowedRoles={['renter']}>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<RenterDashboard />} />
              <Route path="vehicles" element={<MyVehiclesPage />} />
              <Route path="add-vehicle" element={<AddVehiclePage />} />
              <Route path="vehicles/edit/:id" element={<EditVehiclePage />} />
              <Route path="kyc" element={<KYCUploadPage />} />
              <Route path="bookings" element={<BookingRequestsPage />} />
              <Route path="earnings" element={<EarningsPage />} />
              <Route path="reviews" element={<RenterReviewsPage />} />
              <Route path="profile" element={<ProfilePage />} />
            </Route>

            {/* ─── ADMIN DASHBOARD ──────────────────────────────── */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<AdminDashboard />} />
              <Route path="users" element={<ManageUsersPage />} />
              <Route path="vehicles" element={<VehicleApprovalsPage />} />
              <Route path="bookings" element={<AllBookingsPage />} />
              <Route path="payments" element={<PaymentsPage />} />
              <Route path="payouts" element={<PayoutsPage />} />
              <Route path="settings" element={<PlatformSettingsPage />} />
            </Route>

            {/* ─── FALLBACK ─────────────────────────────────────── */}
            <Route path="*" element={
              <div className="min-h-screen flex flex-col items-center justify-center">
                <p className="text-8xl mb-6">🚫</p>
                <h1 className="text-4xl font-bold text-slate-800 mb-3">404 – Page Not Found</h1>
                <p className="text-slate-500 mb-6">The page you're looking for doesn't exist.</p>
                <a href="/" className="btn-primary">Go Home →</a>
              </div>
            } />
          </Routes>
        </Suspense>
      </AuthProvider>
    </BrowserRouter>
  );
};

// Layout wrapper for public pages that show Navbar
const PublicLayout = () => (
  <>
    <Navbar />
    <Outlet />
  </>
);

export default App;
