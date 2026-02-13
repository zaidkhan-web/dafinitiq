import { apiClient } from './client';

export const recommendationsApi = {
  getAll: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return apiClient.get(`/recommendations${qs ? `?${qs}` : ''}`);
  },
  generate: () => apiClient.post('/recommendations/generate', {}),
  adopt: (id) => apiClient.patch(`/recommendations/${id}/adopt`),
};
