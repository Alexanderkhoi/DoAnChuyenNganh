import { apiRequest } from './api.js';

export const getBookingQuote = (payload) =>
  apiRequest('/bookings/quote', { method: 'POST', body: JSON.stringify(payload) });

export const createBooking = (payload) =>
  apiRequest('/bookings', { method: 'POST', body: JSON.stringify(payload) });

export const getMyBookings = (status = 'ALL') =>
  apiRequest(`/bookings/me?status=${encodeURIComponent(status)}`);

export const getBookingDetail = (id) => apiRequest(`/bookings/${id}`);

export const submitBookingRequest = (id, payload) =>
  apiRequest(`/bookings/${id}/requests`, { method: 'POST', body: JSON.stringify(payload) });
