import api from './api';

export const settingsService = {
  async getSettings() {
    const response = await api.get('/settings');
    return response.data?.data ?? null;
  },

  async updateSettings(settings) {
    const response = await api.put('/admin/settings', settings);
    window.dispatchEvent(new CustomEvent('settings-updated', { detail: settings }));
    return response.data;
  },
};

export default settingsService;
