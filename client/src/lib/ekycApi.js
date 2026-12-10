import { apiRequest, apiUpload } from './api.js';

export const getMyEkyc = () => apiRequest('/ekyc/me');

export const uploadEkycDocuments = (formData) => apiUpload('/ekyc/submissions', formData);

export const confirmEkycSubmission = (id, payload) =>
  apiRequest(`/ekyc/submissions/${id}/confirm`, { method: 'PATCH', body: JSON.stringify(payload) });

export const getMyProfile = () => apiRequest('/me/profile');

export const updateMyProfile = (payload) =>
  apiRequest('/me/profile', { method: 'PATCH', body: JSON.stringify(payload) });

export const changeMyPassword = (payload) =>
  apiRequest('/me/password', { method: 'PATCH', body: JSON.stringify(payload) });
