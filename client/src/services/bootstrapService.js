import api from './api';
import { normalizePagination } from './productService';

const LEGACY_CACHE_KEYS = [
  'vec_customized_products',
  'vec_ticker_settings',
  'vec_coupon_ticker_settings',
  'vec_banner_settings',
  'vec_store_settings',
  'vec_coupons_catalog',
  'vec_orders_catalog',
  'user',
];

export function clearStaleMockCaches() {
  try {
    LEGACY_CACHE_KEYS.forEach((key) => localStorage.removeItem(key));
  } catch {}
}

export async function bootstrapApplication(onProgress) {
  clearStaleMockCaches();

  const report = (progress, statusMessage) => {
    if (typeof onProgress === 'function') {
      onProgress({ progress, statusMessage });
    }
  };

  report(8, 'Connecting to database...');

  const healthRes = await api.get('/health', {
    params: { _t: Date.now() },
    timeout: 12000,
  });

  if (healthRes.data?.database_connected !== true) {
    throw new Error('Database connection is not active yet. Waiting for database...');
  }

  report(30, 'Database connected. Loading catalog & store content...');

  let completed = 0;
  const totalSteps = 7;

  const trackStep = async (label, promise) => {
    const result = await promise;
    completed += 1;
    const pct = 30 + Math.round((completed / totalSteps) * 62);
    report(pct, `Loaded ${label}...`);
    return result;
  };

  const [
    settingsRes,
    mainTickerRes,
    couponTickerRes,
    couponsRes,
    bannersRes,
    categoriesRes,
    productsRes,
  ] = await Promise.all([
    trackStep('store settings', api.get('/settings')),
    trackStep('announcements', api.get('/ticker')),
    trackStep('promo bar', api.get('/ticker/coupon')),
    trackStep('offers', api.get('/coupons')),
    trackStep('banners', api.get('/banners')),
    trackStep('categories', api.get('/categories')),
    trackStep(
      'product catalog',
      api.get('/products', { params: { page: 1, limit: 12, sort: 'newest' } })
    ),
  ]);

  const productsPayload = productsRes.data?.data;
  const rawProducts = productsPayload?.products;
  const categories = categoriesRes.data?.data;

  if (!Array.isArray(rawProducts) || rawProducts.length === 0 || !Array.isArray(categories)) {
    throw new Error('Catalog content is not available from the database yet.');
  }

  report(96, 'Finalizing storefront...');

  const normalizedProductsPage = {
    products: rawProducts,
    brands: Array.isArray(productsPayload?.brands) ? productsPayload.brands : [],
    pagination: normalizePagination(productsPayload?.pagination, rawProducts.length, 1, 12),
  };

  report(100, 'Ready');

  return {
    settings: settingsRes.data?.data || {},
    mainTicker: mainTickerRes.data?.data || null,
    couponTicker: couponTickerRes.data?.data || null,
    coupons: Array.isArray(couponsRes.data?.data) ? couponsRes.data.data : [],
    banners: bannersRes.data?.data || null,
    categories,
    productsPage: normalizedProductsPage,
  };
}

export default bootstrapApplication;
