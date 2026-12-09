import api from './api';

export const contactService = {
  /**
   * Submit contact inquiry
   */
  async submitContact(data) {
    const response = await api.post('/contact', data);
    return response.data;
  },
};

export default contactService;
