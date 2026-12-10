import { apiRequest } from './api.js';

export const getPolicies = () => apiRequest('/content/policies');
export const getContactContent = () => apiRequest('/content/contact');
export const getFaqs = () => apiRequest('/content/faqs');
export const submitSupportTicket = (payload) =>
  apiRequest('/support/tickets', { method: 'POST', body: JSON.stringify(payload) });
