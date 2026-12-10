import { apiRequest, apiUpload } from './api.js';

export const getStaffCustomers = (q = '') =>
  apiRequest(`/staff/customers${q ? `?q=${encodeURIComponent(q)}` : ''}`);

export const getAdminUsersList = (params = {}) => {
  const qs = new URLSearchParams(params).toString();
  return apiRequest(`/admin/users${qs ? `?${qs}` : ''}`);
};
export const createAdminUser = (payload) =>
  apiRequest('/admin/users', { method: 'POST', body: JSON.stringify(payload) });
export const updateUserRole = (id, role) =>
  apiRequest(`/admin/users/${id}/role`, { method: 'PATCH', body: JSON.stringify({ role }) });
export const updateUserStatus = (id, isActive) =>
  apiRequest(`/admin/users/${id}/status`, { method: 'PATCH', body: JSON.stringify({ isActive }) });

export const createCarType = (payload) =>
  apiRequest('/admin/car-types', { method: 'POST', body: JSON.stringify(payload) });
export const updateCarType = (id, payload) =>
  apiRequest(`/admin/car-types/${id}`, { method: 'PATCH', body: JSON.stringify(payload) });
export const deleteCarType = (id) =>
  apiRequest(`/admin/car-types/${id}`, { method: 'DELETE' });

export const createAdminCar = (formData) => apiUpload('/admin/cars', formData);
export const updateAdminCar = (id, payload) =>
  apiRequest(`/admin/cars/${id}`, { method: 'PATCH', body: JSON.stringify(payload) });
export const deleteAdminCar = (id) =>
  apiRequest(`/admin/cars/${id}`, { method: 'DELETE' });
export const updateCarStatus = (id, status) =>
  apiRequest(`/cars/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });

export const getEkycSubmissions = (params = {}) => {
  const qs = new URLSearchParams(params).toString();
  return apiRequest(`/ekyc/submissions${qs ? `?${qs}` : ''}`);
};
export const getEkycDetail = (id) => apiRequest(`/ekyc/submissions/${id}`);
export const reviewEkycSubmission = (id, payload) =>
  apiRequest(`/ekyc/submissions/${id}/review`, { method: 'PATCH', body: JSON.stringify(payload) });

export const getAllBookings = (params = {}) => {
  const qs = new URLSearchParams(params).toString();
  return apiRequest(`/bookings${qs ? `?${qs}` : ''}`);
};
export const handoverBooking = (id, payload) =>
  apiRequest(`/bookings/${id}/handover`, { method: 'POST', body: JSON.stringify(payload) });
export const returnBooking = (id, payload) =>
  apiRequest(`/bookings/${id}/return`, { method: 'POST', body: JSON.stringify(payload) });
export const handleBookingRequest = (reqId, payload) =>
  apiRequest(`/booking-requests/${reqId}`, { method: 'PATCH', body: JSON.stringify(payload) });

export const getAdminPayments = (params = {}) => {
  const qs = new URLSearchParams(params).toString();
  return apiRequest(`/admin/payments${qs ? `?${qs}` : ''}`);
};
export const getAdminPaymentDetail = (id) => apiRequest(`/admin/payments/${id}`);
export const refundAdminPayment = (id, amount) =>
  apiRequest(`/admin/payments/${id}/refund`, { method: 'POST', body: JSON.stringify({ amount }) });

export const getReportsSummary = (params = {}) => {
  const qs = new URLSearchParams(params).toString();
  return apiRequest(`/admin/reports/summary${qs ? `?${qs}` : ''}`);
};

export const updatePolicyPage = (slug, payload) =>
  apiRequest(`/admin/content/policies/${slug}`, { method: 'PUT', body: JSON.stringify(payload) });
export const createFaq = (payload) =>
  apiRequest('/admin/content/faqs', { method: 'POST', body: JSON.stringify(payload) });
export const deleteFaq = (id) =>
  apiRequest(`/admin/content/faqs/${id}`, { method: 'DELETE' });

export const getStaffChats = (status = 'ALL') =>
  apiRequest(`/staff/chats?status=${encodeURIComponent(status)}`);
export const assignStaffChat = (id) =>
  apiRequest(`/staff/chats/${id}/assign`, { method: 'POST' });
export const sendStaffChatMessage = (id, content) =>
  apiRequest(`/staff/chats/${id}/messages`, { method: 'POST', body: JSON.stringify({ content }) });
export const closeStaffChat = (id) =>
  apiRequest(`/staff/chats/${id}/close`, { method: 'POST' });

export const getSupportTickets = () => apiRequest('/support/tickets');
export const getSupportTicketDetail = (id) => apiRequest(`/support/tickets/${id}`);
export const replySupportTicket = (id, body) =>
  apiRequest(`/support/tickets/${id}/messages`, { method: 'POST', body: JSON.stringify({ body }) });

export const getAdminChatbotSettings = () => apiRequest('/admin/chatbot/settings');
export const updateAdminChatbotSettings = (payload) =>
  apiRequest('/admin/chatbot/settings', { method: 'PUT', body: JSON.stringify(payload) });
