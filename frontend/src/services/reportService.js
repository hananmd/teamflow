import { apiRequest } from './apiClient';

export function getOverdueTasksByUser(signal) {
  return apiRequest('/api/reports/overdue-by-user', {
    method: 'GET',
    signal,
  });
}
