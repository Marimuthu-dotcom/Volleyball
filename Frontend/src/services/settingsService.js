import api from './api.js';

export const groundService = {
  async getSettings() {
    const res = await api.get('/ground');
    return res.data;
  },
  async updateSettings(payload) {
    const res = await api.put('/ground', payload);
    return res.data;
  },
};

export const settingsService = {
  async getSystemSettings() {
    const res = await api.get('/system');
    return res.data;
  },
  async updateSystemSettings(payload) {
    const res = await api.put('/system', payload);
    return res.data;
  },
  async runExpiryNow() {
    const res = await api.post('/system/run-expiry');
    return res.data;
  },
  async clearDemoData() {
    const res = await api.post('/system/clear-demo');
    return res.data;
  },
  async restoreDemoData() {
    const res = await api.post('/system/restore-demo');
    return res.data;
  },
};

export const notificationsService = {
  async list() {
    const res = await api.get('/notifications');
    return res.data;
  },
  async markRead(id) {
    const res = await api.patch(`/notifications/${id}/read`);
    return res.data;
  },
  async markAllRead() {
    const res = await api.post('/notifications/read-all');
    return res.data;
  },
};

export const announcementsService = {
  async list(activeOnly = false) {
    const res = await api.get('/announcements', { params: { activeOnly } });
    return res.data;
  },
  async create(payload) {
    const res = await api.post('/announcements', payload);
    return res.data;
  },
  async update(id, payload) {
    const res = await api.put(`/announcements/${id}`, payload);
    return res.data;
  },
};

export const auditService = {
  async list() {
    const res = await api.get('/audit-logs');
    return res.data;
  },
};
