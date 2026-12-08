import api from './api';
import couponService from './couponService';

export const adminService = {
  /**
   * Get dashboard metrics and recent activity from database
   */
  async getDashboard() {
    const response = await api.get('/admin/dashboard');
    return response.data;
  },

  /**
   * Get users list from database
   */
  async getUsers(params = {}) {
    const response = await api.get('/admin/users', { params });
    return response.data;
  },

  /**
   * Toggle user active status in database
   */
  async updateUserStatus(userId, isActive) {
    const response = await api.put(`/admin/users/${encodeURIComponent(userId)}/status`, {
      is_active: isActive,
    });
    return response.data;
  },

  /**
   * Get orders list from database
   */
  async getOrders(params = {}) {
    const response = await api.get('/admin/orders', { params });
    return response.data;
  },

  /**
   * Update order status in database
   */
  async updateOrderStatus(orderId, data) {
    const response = await api.put(`/admin/orders/${encodeURIComponent(orderId)}/status`, data);
    return response.data;
  },

  /**
   * Categories CRUD
   */
  async getCategories() {
    const response = await api.get('/admin/categories');
    return response.data;
  },
  async createCategory(data) {
    const response = await api.post('/admin/categories', data);
    return response.data;
  },
  async updateCategory(id, data) {
    const response = await api.put(`/admin/categories/${encodeURIComponent(id)}`, data);
    return response.data;
  },
  async deleteCategory(id) {
    const response = await api.delete(`/admin/categories/${encodeURIComponent(id)}`);
    return response.data;
  },

  /**
   * Coupons CRUD
   */
  getCoupons() {
    return couponService.getCoupons();
  },
  createCoupon(data) {
    return couponService.createCoupon(data);
  },
  updateCoupon(id, data) {
    return couponService.updateCoupon(id, data);
  },
  deleteCoupon(id) {
    return couponService.deleteCoupon(id);
  },

  /**
   * Reviews Moderation
   */
  async getReviews() {
    const response = await api.get('/admin/reviews');
    return response.data;
  },
  async toggleReviewVisibility(id, isVisible) {
    const response = await api.put(`/admin/reviews/${encodeURIComponent(id)}/visibility`, {
      is_visible: isVisible,
    });
    return response.data;
  },
  async deleteReview(id) {
    const response = await api.delete(`/admin/reviews/${encodeURIComponent(id)}`);
    return response.data;
  },
};

export default adminService;
