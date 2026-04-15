import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Loader from './Loader';

/**
 * ProtectedRoute: wraps routes that require authentication and/or specific roles.
 * allowedRoles: array of roles allowed e.g. ['buyer'], ['renter'], ['admin']
 */
const ProtectedRoute = ({ children, allowedRoles = [] }) => {
    const { user, loading, isAuthenticated } = useAuth();
    const location = useLocation();

    if (loading) {
        return <Loader fullScreen text="Checking authentication..." />;
    }

    if (!isAuthenticated) {
        return <Navigate to="/login" state={{ from: location }} replace />;
    }

    if (allowedRoles.length > 0 && !allowedRoles.includes(user?.role)) {
        // Redirect to appropriate dashboard
        const dashboardMap = { buyer: '/buyer', renter: '/renter', admin: '/admin' };
        return <Navigate to={dashboardMap[user?.role] || '/'} replace />;
    }

    return children;
};

export default ProtectedRoute;
