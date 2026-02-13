import { apiClient } from './client';

export const stripeApi = {
  createCheckoutSession: () => apiClient.post('/stripe/create-checkout-session', {}),
  verifySession: (sessionId) => apiClient.get(`/stripe/verify-session?session_id=${encodeURIComponent(sessionId)}`),
};
