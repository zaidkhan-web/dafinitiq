import { apiClient } from './client';

export const usersApi = {
  list: () => apiClient.get('/users'),
  updateSubscription: (userId, subscriptionTier) =>
    apiClient.patch(`/users/${userId}/subscription`, { subscriptionTier }),
};
