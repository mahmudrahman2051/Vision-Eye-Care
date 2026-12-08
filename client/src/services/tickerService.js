import api from './api';

// Editor reset templates only (never returned as public fallback data)
export const DEFAULT_TICKER_SETTINGS = {
  enabled: false,
  speed: 28,
  direction: 'left',
  backgroundColor: '#000000',
  textColor: '#FFFFFF',
  accentColor: '#FFFFFF',
  pauseOnHover: true,
  separator: '✦',
  messages: [],
};

export const DEFAULT_COUPON_TICKER_SETTINGS = {
  enabled: false,
  speed: 24,
  direction: 'left',
  pauseOnHover: true,
  backgroundColor: '#000000',
  textColor: '#FFFFFF',
  accentColor: '#FFFFFF',
  separator: '✦',
  promptText: '[Click to Copy]',
};

export const tickerService = {
  /**
   * Fetch active main marquee ticker settings from database
   */
  async getSettings() {
    const response = await api.get('/ticker');
    return response.data?.data ?? null;
  },

  /**
   * Update main marquee ticker settings in database (admin only)
   */
  async updateSettings(settings) {
    const response = await api.put('/admin/ticker', settings);
    window.dispatchEvent(new CustomEvent('ticker-updated', { detail: settings }));
    return response.data;
  },

  /**
   * Fetch active coupon marquee ticker settings from database
   */
  async getCouponTickerSettings() {
    const response = await api.get('/ticker/coupon');
    return response.data?.data ?? null;
  },

  /**
   * Update coupon marquee ticker settings in database (admin only)
   */
  async updateCouponTickerSettings(settings) {
    const response = await api.put('/admin/coupon-ticker', settings);
    window.dispatchEvent(new CustomEvent('coupon-ticker-updated', { detail: settings }));
    return response.data;
  },
};

export default tickerService;
