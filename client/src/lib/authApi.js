const API = import.meta.env.VITE_API_URL ?? 'http://localhost:4000';

async function request(path, options = {}) {
  const response = await fetch(`${API}/api/auth/${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options.headers },
    credentials: 'include',
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Có lỗi xảy ra.');
  return data;
}

export const loginUser = (payload) => request('login', { method: 'POST', body: JSON.stringify(payload) });
export const loginWithGoogle = (credential) => request('google', { method: 'POST', body: JSON.stringify({ credential }) });
export const sendRegistrationOtp = (payload) => request('register/send-otp', { method: 'POST', body: JSON.stringify(payload) });
export const verifyRegistrationOtp = (email, code) => request('register/verify-otp', { method: 'POST', body: JSON.stringify({ email, code }) });
export const getCurrentUser = () => request('me');
export const logoutUser = () => request('logout', { method: 'POST' });
