import api from './api';

export const DEFAULT_COUPONS = [];

export const couponService = {
  /**
   * Fetch all coupons (Admin)
   */
  async getCoupons() {
    const response = await api.get('/admin/coupons');
    const list = Array.isArray(response.data?.data) ? response.data.data : [];
    return { status: 'success', data: list };
  },

  /**
   * Fetch active coupons from public endpoint
   */
  async getActiveCoupons() {
    const response = await api.get('/coupons');
    return Array.isArray(response.data?.data) ? response.data.data : [];
  },

  /**
   * Create a new coupon (Admin)
   */
  async createCoupon(data) {
    const response = await api.post('/admin/coupons', data);
    try {
      const active = await this.getActiveCoupons();
      window.dispatchEvent(new CustomEvent('coupons-updated', { detail: active }));
    } catch {}
    return response.data;
  },

  /**
   * Update an existing coupon (Admin)
   */
  async updateCoupon(id, data) {
    const response = await api.put(`/admin/coupons/${encodeURIComponent(id)}`, data);
    try {
      const active = await this.getActiveCoupons();
      window.dispatchEvent(new CustomEvent('coupons-updated', { detail: active }));
    } catch {}
    return response.data;
  },

  /**
   * Delete a coupon (Admin)
   */
  async deleteCoupon(id) {
    const response = await api.delete(`/admin/coupons/${encodeURIComponent(id)}`);
    try {
      const active = await this.getActiveCoupons();
      window.dispatchEvent(new CustomEvent('coupons-updated', { detail: active }));
    } catch {}
    return response.data;
  },

  /**
   * Validate a coupon code via database API
   */
  async validateCoupon(code, amount) {
    try {
      const response = await api.post('/coupons/validate', { code, amount });
      return response.data;
    } catch (err) {
      throw new Error(err.response?.data?.message || err.message || 'Invalid coupon code.');
    }
  },
};

export default couponService;
