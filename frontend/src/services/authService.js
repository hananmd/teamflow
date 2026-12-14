import { apiRequest } from './apiClient';

export function syncUserProfile(name = null, signal = undefined) {
  return apiRequest('/api/auth/sync', {
    method: 'POST',
    body: name ? { name } : {},
    signal,
  });
}

export function getCurrentUserProfile(signal = undefined) {
  return apiRequest('/api/auth/me', {
    method: 'GET',
    signal,
  });
}
