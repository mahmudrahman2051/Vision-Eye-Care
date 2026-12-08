import api from './api';

export const orderService = {
  /**
   * Place a new order in database
   */
  async createOrder(orderData) {
    const response = await api.post('/orders', orderData);
    return response.data;
  },

  /**
   * Fetch current user's order history from database
   */
  async getUserOrders() {
    const response = await api.get('/orders');
    return response.data;
  },

  /**
   * Fetch single order details from database
   */
  async getOrderById(id) {
    const response = await api.get(`/orders/${encodeURIComponent(id)}`);
    return response.data;
  },

  /**
   * Cancel order if still pending
   */
  async cancelOrder(id) {
    const response = await api.put(`/orders/${encodeURIComponent(id)}/cancel`);
    return response.data;
  },
};

export default orderService;
