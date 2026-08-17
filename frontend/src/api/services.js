import API from './axios';

export const authAPI = {
    register: (data) => API.post('/auth/register', data),
    login: (data) => API.post('/auth/login', data),
    logout: () => API.post('/auth/logout'),
    getMe: () => API.get('/auth/me'),
    updateProfile: (data) => API.patch('/auth/update-profile', data),
    changePassword: (data) => API.patch('/auth/change-password', data),
    forgotPassword: (data) => API.post('/auth/forgot-password', data),
    resetPassword: (token, data) => API.post(`/auth/reset-password/${token}`, data),
    uploadKYC: (data) => API.post('/auth/upload-kyc', data),
    toggleWishlist: (vehicleId) => API.post(`/auth/wishlist/${vehicleId}`),
    getWishlist: () => API.get('/auth/wishlist'),
};

export const vehicleAPI = {
    getAll: (params) => API.get('/vehicles', { params }),
    getOne: (id) => API.get(`/vehicles/${id}`),
    create: (data) => API.post('/vehicles', data),
    update: (id, data) => API.patch(`/vehicles/${id}`, data),
    delete: (id) => API.delete(`/vehicles/${id}`),
    getMyVehicles: () => API.get('/vehicles/renter/my-vehicles'),
    checkAvailability: (id, params) => API.get(`/vehicles/${id}/availability`, { params }),
    getHoldStatus: (id) => API.get(`/vehicles/${id}/hold-status`),
};

export const bookingAPI = {
    create: (data) => API.post('/bookings', data),
    getMyBookings: (params) => API.get('/bookings/my-bookings', { params }),
    getRenterBookings: (params) => API.get('/bookings/renter/requests', { params }),
    updateStatus: (id, data) => API.patch(`/bookings/${id}/status`, data),
    cancel: (id, data) => API.patch(`/bookings/${id}/cancel`, data),
    complete: (id, data) => API.patch(`/bookings/${id}/complete`, data),
    requestExtension: (id, data) => API.patch(`/bookings/${id}/extension-request`, data),
    requestReturn: (id, data) => API.patch(`/bookings/${id}/return-request`, data),
    respondExtension: (id, data) => API.patch(`/bookings/${id}/extension-response`, data),
    raiseDispute: (id, data) => API.patch(`/bookings/${id}/dispute`, data),
    resolveDispute: (id, data) => API.patch(`/bookings/${id}/dispute/resolve`, data),
    getEarnings: () => API.get('/bookings/renter/earnings'),
};

export const paymentAPI = {
    createOrder: (data) => API.post('/payments/create-order', data),
    createExtensionOrder: (data) => API.post('/payments/create-extension-order', data),
    verifyPayment: (data) => API.post('/payments/verify', data),
    getByBooking: (bookingId) => API.get(`/payments/booking/${bookingId}`),
};

export const reviewAPI = {
    create: (data) => API.post('/reviews', data),
    getVehicleReviews: (vehicleId, params) => API.get(`/reviews/vehicle/${vehicleId}`, { params }),
    delete: (id) => API.delete(`/reviews/${id}`),
    reply: (id, data) => API.patch(`/reviews/${id}/reply`, data),
};

export const adminAPI = {
    getDashboard: () => API.get('/admin/dashboard'),
    getPublicStats: () => API.get('/admin/stats'),
    getUsers: (params) => API.get('/admin/users', { params }),
    suspendUser: (id) => API.patch(`/admin/users/${id}/suspend`),
    verifyKYC: (userId) => API.patch(`/admin/users/${userId}/verify-kyc`),
    rejectKYC: (userId) => API.patch(`/admin/users/${userId}/reject-kyc`),
    getVehicles: (params) => API.get('/admin/vehicles', { params }),
    approveVehicle: (id, data) => API.patch(`/admin/vehicles/${id}/approve`, data),
    getBookings: (params) => API.get('/admin/bookings', { params }),
    getPayments: (params) => API.get('/admin/payments', { params }),
    getPayouts: (params) => API.get('/admin/payouts', { params }),
    releasePayout: (bookingId, data) => API.patch(`/admin/payouts/${bookingId}/release`, data),
    updateCommission: (data) => API.patch('/admin/settings/commission', data),
    getLateReturnPolicy: () => API.get('/admin/settings/late-return'),
    updateLateReturnPolicy: (data) => API.patch('/admin/settings/late-return', data),
    refundPayment: (paymentId) => API.post(`/payments/refund/${paymentId}`),
    resolveDispute: (id, data) => API.patch(`/bookings/${id}/dispute/resolve`, data),
};
