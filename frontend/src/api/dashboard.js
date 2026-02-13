import { apiClient } from './client';

export const dashboardApi = {
  getOverview: () => apiClient.get('/dashboard/overview'),
};
