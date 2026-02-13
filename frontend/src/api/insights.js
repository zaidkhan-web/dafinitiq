import { apiClient } from './client';

export const insightsApi = {
  getAll: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return apiClient.get(`/insights${qs ? `?${qs}` : ''}`);
  },
  generate: () => apiClient.post('/insights/generate', {}),
  markAsRead: (id) => apiClient.patch(`/insights/${id}/read`),
};
