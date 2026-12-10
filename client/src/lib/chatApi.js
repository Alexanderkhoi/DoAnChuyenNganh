import { apiRequest } from './api.js';

export const getChatSettings = () => apiRequest('/chat/settings');

export const createChatSession = (pageContext = '/') =>
  apiRequest('/chat/sessions', { method: 'POST', body: JSON.stringify({ pageContext }) });

export const getChatMessages = (publicId) =>
  apiRequest(`/chat/sessions/${encodeURIComponent(publicId)}/messages`);

export const sendChatMessage = (publicId, content) =>
  apiRequest(`/chat/sessions/${encodeURIComponent(publicId)}/messages`, {
    method: 'POST',
    body: JSON.stringify({ content }),
  });

export const requestChatHandoff = (publicId) =>
  apiRequest(`/chat/sessions/${encodeURIComponent(publicId)}/handoff`, { method: 'POST' });

export const sendChatFeedback = (messageId, feedback) =>
  apiRequest(`/chat/messages/${messageId}/feedback`, { method: 'PATCH', body: JSON.stringify({ feedback }) });
