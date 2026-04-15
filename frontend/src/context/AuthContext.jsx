import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authAPI } from '../api/services';
import toast from 'react-hot-toast';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(() => {
        try {
            const stored = localStorage.getItem('pnd_user');
            return stored ? JSON.parse(stored) : null;
        } catch {
            return null;
        }
    });
    const [loading, setLoading] = useState(true);

    // Verify token on mount
    useEffect(() => {
        let isMounted = true;
        const token = localStorage.getItem('pnd_token');
        if (token) {
            authAPI.getMe()
                .then((res) => {
                    if (isMounted) {
                        setUser(res.data.data.user);
                        localStorage.setItem('pnd_user', JSON.stringify(res.data.data.user));
                    }
                })
                .catch(() => {
                    if (isMounted) {
                        localStorage.removeItem('pnd_token');
                        localStorage.removeItem('pnd_user');
                        setUser(null);
                    }
                })
                .finally(() => {
                    if (isMounted) setLoading(false);
                });
        } else {
            setLoading(false);
        }
        return () => { isMounted = false; };
    }, []);

    const login = useCallback(async (credentials) => {
        const res = await authAPI.login(credentials);
        const { token, user: userData } = res.data.data;
        localStorage.setItem('pnd_token', token);
        localStorage.setItem('pnd_user', JSON.stringify(userData));
        setUser(userData);
        return userData;
    }, []);

    const register = useCallback(async (credentials) => {
        const res = await authAPI.register(credentials);
        const { token, user: userData } = res.data.data;
        localStorage.setItem('pnd_token', token);
        localStorage.setItem('pnd_user', JSON.stringify(userData));
        setUser(userData);
        return userData;
    }, []);

    const logout = useCallback(async () => {
        try {
            await authAPI.logout();
        } catch (error) {
            // Error handled via toast notification
        
        }
        localStorage.removeItem('pnd_token');
        localStorage.removeItem('pnd_user');
        setUser(null);
        toast.success('Logged out successfully');
    }, []);

    const updateUser = useCallback((updatedUser) => {
        setUser(updatedUser);
        localStorage.setItem('pnd_user', JSON.stringify(updatedUser));
    }, []);

    const value = {
        user,
        loading,
        login,
        register,
        logout,
        updateUser,
        isAuthenticated: !!user,
        isBuyer: user?.role === 'buyer',
        isRenter: user?.role === 'renter',
        isAdmin: user?.role === 'admin',
    };

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) throw new Error('useAuth must be used within AuthProvider');
    return context;
};
