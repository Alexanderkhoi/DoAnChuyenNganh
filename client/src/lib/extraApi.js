import { apiRequest } from './api.js';

export const getActivePromotions = () => apiRequest('/promotions');
export const validatePromotion = (code, subtotal) =>
  apiRequest('/promotions/validate', { method: 'POST', body: JSON.stringify({ code, subtotal }) });

export const getAdminPromotions = () => apiRequest('/admin/promotions');
export const createAdminPromotion = (payload) =>
  apiRequest('/admin/promotions', { method: 'POST', body: JSON.stringify(payload) });
export const toggleAdminPromotion = (id, isActive) =>
  apiRequest(`/admin/promotions/${id}`, { method: 'PATCH', body: JSON.stringify({ isActive }) });
export const deleteAdminPromotion = (id) =>
  apiRequest(`/admin/promotions/${id}`, { method: 'DELETE' });

export const getCarReviews = (carId) => apiRequest(`/cars/${carId}/reviews`);
export const createCarReview = (carId, payload) =>
  apiRequest(`/cars/${carId}/reviews`, { method: 'POST', body: JSON.stringify(payload) });
export const replyReview = (reviewId, comment) =>
  apiRequest(`/reviews/${reviewId}/reply`, { method: 'POST', body: JSON.stringify({ comment }) });

export const getMyWallets = () => apiRequest('/wallets');
export const requestWalletOtp = (payload) =>
  apiRequest('/wallets/request-otp', { method: 'POST', body: JSON.stringify(payload) });
export const verifyWalletOtp = (payload) =>
  apiRequest('/wallets/verify-otp', { method: 'POST', body: JSON.stringify(payload) });
export const deleteWallet = (id) => apiRequest(`/wallets/${id}`, { method: 'DELETE' });

export const getMyNotifications = () => apiRequest('/notifications');
export const markNotificationRead = (id) =>
  apiRequest(`/notifications/${id}/read`, { method: 'PATCH' });
export const markAllNotificationsRead = () =>
  apiRequest('/notifications/read-all', { method: 'PATCH' });
