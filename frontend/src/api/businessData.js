import { apiClient } from './client';

export const businessDataApi = {
  list: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return apiClient.get(`/business-data${qs ? `?${qs}` : ''}`);
  },
  create: (data) => apiClient.post('/business-data', data),
  createBulk: (items) => apiClient.post('/business-data/bulk', { items }),
  update: (id, data) => apiClient.patch(`/business-data/${id}`, data),
  delete: (id) => apiClient.delete(`/business-data/${id}`),
};
