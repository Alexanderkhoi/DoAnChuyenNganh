const API = import.meta.env.VITE_API_URL ?? 'http://localhost:4000';

async function apiRequest(path, options = {}) {
  const response = await fetch(`${API}/api/${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options.headers },
    credentials: 'include',
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Có lỗi xảy ra.');
  return data;
}

export const getStaffOverview = () => apiRequest('staff/overview');
export const getAdminUsers = () => apiRequest('admin/users');
export const updateAdminUserRole = (userId, role) =>
  apiRequest(`admin/users/${encodeURIComponent(userId)}/role`, {
    method: 'PATCH',
    body: JSON.stringify({ role }),
  });
export const updateAdminUserStatus = (userId, isActive) =>
  apiRequest(`admin/users/${encodeURIComponent(userId)}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ isActive }),
  });
