import api from './api.js';

export const attendanceService = {
  async markArrival(coords) {
    const res = await api.post('/attendance/arrive', coords);
    return res.data;
  },
  async markDeparture() {
    const res = await api.post('/attendance/depart');
    return res.data;
  },
  async getMyStatus() {
    const res = await api.get('/attendance/my-status');
    return res.data;
  },
  async getHistory(params = {}) {
    const res = await api.get('/attendance/history', { params });
    return res.data;
  },
  async getAdminLive() {
    const res = await api.get('/attendance/admin/live');
    return res.data;
  },
  async correctSession(sessionId, payload) {
    const res = await api.patch(`/attendance/${sessionId}/correct`, payload);
    return res.data;
  },
};
