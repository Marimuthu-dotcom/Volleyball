import api from './api.js';

export const analyticsService = {
  async getOverall(range = '7d') {
    const res = await api.get('/analytics/overall', { params: { range } });
    return res.data;
  },
  async getPlayerAnalytics(playerId, range = '30d') {
    const res = await api.get(`/analytics/player/${playerId}`, { params: { range } });
    return res.data;
  },
  async getMyAnalytics(range = '30d') {
    const res = await api.get('/analytics/me', { params: { range } });
    return res.data;
  },
  async getMyInsights() {
    const res = await api.get('/analytics/insights');
    return res.data;
  },
};
