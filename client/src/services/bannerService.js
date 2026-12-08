import api from './api';

export const bannerService = {
  async getBanners() {
    const response = await api.get('/banners');
    return response.data?.data ?? null;
  },

  async updateBanners(data) {
    const response = await api.put('/admin/banners', data);
    window.dispatchEvent(new CustomEvent('banners-updated', { detail: data }));
    return response.data;
  },
};

export default bannerService;
