import api from './api.js';

export const playersService = {
  async list() {
    const res = await api.get('/players');
    return res.data;
  },
  async getById(id) {
    const res = await api.get(`/players/${id}`);
    return res.data;
  },
  async invite(payload) {
    const res = await api.post('/players/invite', payload);
    return res.data;
  },
  async listInvitations() {
    const res = await api.get('/players/invitations');
    return res.data;
  },
  async update(id, payload) {
    const res = await api.put(`/players/${id}`, payload);
    return res.data;
  },
  async updateStatus(id, status, reason) {
    const res = await api.patch(`/players/${id}/status`, { status, reason });
    return res.data;
  },
};
