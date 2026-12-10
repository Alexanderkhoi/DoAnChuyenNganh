import { apiRequest } from './api.js';

export function getCarTypes() {
  return apiRequest('/car-types');
}

export function getCars(params = {}) {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '' && v !== 'Tất cả' && v !== 'all') {
      qs.set(k, String(v));
    }
  }
  const query = qs.toString();
  return apiRequest(`/cars${query ? `?${query}` : ''}`);
}

export function getCarDetail(idOrSlug) {
  return apiRequest(`/cars/${encodeURIComponent(idOrSlug)}`);
}

export function checkCarAvailability(idOrSlug, from, to) {
  const qs = new URLSearchParams({ from, to }).toString();
  return apiRequest(`/cars/${encodeURIComponent(idOrSlug)}/availability?${qs}`);
}
