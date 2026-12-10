import { apiRequest } from './api.js';

export const createPayment = (orderId, provider = 'VNPAY') =>
  apiRequest(`/payments/${orderId}/create`, { method: 'POST', body: JSON.stringify({ provider }) });

export const confirmSandboxPayment = (txnRef, success = true) =>
  apiRequest('/payments/sandbox/confirm', { method: 'POST', body: JSON.stringify({ txnRef, success }) });
