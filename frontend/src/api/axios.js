import axios from 'axios';

const API = axios.create({
    baseURL: import.meta.env.VITE_API_URL || '/api/v1',
    withCredentials: true,
    headers: { 'Content-Type': 'application/json' },
});

// Attach token from localStorage on every request
API.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('pnd_token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        // Let axios set the correct Content-Type (with boundary) for FormData
        if (config.data instanceof FormData) {
            delete config.headers['Content-Type'];
        }
        return config;
    },
    (error) => Promise.reject(error)
);

// Handle 401 globally (token expired)
API.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            localStorage.removeItem('pnd_token');
            localStorage.removeItem('pnd_user');
            window.location.href = '/login';
        }
        return Promise.reject(error?.response?.data || error);
    }
);

export default API;
