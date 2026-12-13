import api from './api.js';

export const authService = {
  async login(email, password) {
    const res = await api.post('/auth/login', { email, password });
    return res.data;
  },
  async getMe() {
    const res = await api.get('/auth/me');
    return res.data;
  },
  async updateProfile(payload) {
    const res = await api.put('/auth/profile', payload);
    return res.data;
  },
  async validateInvitation(token) {
    const res = await api.get(`/auth/invite/${encodeURIComponent(token)}`);
    return res.data;
  },
  async registerViaInvite(payload) {
    const res = await api.post('/auth/register-invite', payload);
    return res.data;
  },
  async forgotPassword(email) {
    const res = await api.post('/auth/forgot-password', { email });
    return res.data;
  },
  async resetPassword(token, newPassword) {
    const res = await api.post('/auth/reset-password', { token, newPassword });
    return res.data;
  },
  async healthCheck() {
    const res = await api.get('/health');
    return res.data;
  },
};
