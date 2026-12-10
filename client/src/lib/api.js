export const API_BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:4000';

export async function apiRequest(path, options = {}) {
  const response = await fetch(`${API_BASE}/api${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options.headers },
    credentials: 'include',
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || 'Có lỗi xảy ra.');
  return data;
}

export async function apiUpload(path, formData, method = 'POST') {
  const response = await fetch(`${API_BASE}/api${path}`, {
    method,
    body: formData,
    credentials: 'include',
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const err = new Error(data.message || 'Không thể tải tệp lên.');
    err.data = data;
    throw err;
  }
  return data;
}

export function resolveAssetUrl(url) {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) return url;
  if (url.startsWith('/uploads/')) return `${API_BASE}${url}`;
  return url;
}

export function formatVnd(amount) {
  const n = Number(amount || 0);
  if (!Number.isFinite(n)) return '0đ';
  return `${n.toLocaleString('vi-VN')}đ`;
}

export function formatDateTime(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short', hour12: false });
}
