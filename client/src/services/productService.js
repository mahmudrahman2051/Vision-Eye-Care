import api from './api';

export function normalizePagination(pag = {}, fallbackTotal = 0, fallbackPage = 1, fallbackLimit = 12) {
  const limit = Math.max(1, parseInt(pag.limit ?? fallbackLimit, 10) || 12);
  const total = parseInt(pag.total ?? pag.total_products ?? fallbackTotal, 10) || 0;
  const page = Math.max(1, parseInt(pag.page ?? pag.current_page ?? fallbackPage, 10) || 1);
  const totalPages = Math.max(1, parseInt(pag.totalPages ?? pag.total_pages ?? Math.ceil(total / limit), 10) || 1);
  return {
    page,
    totalPages,
    total,
    current_page: page,
    total_pages: totalPages,
    total_products: total,
    limit,
  };
}

export const productService = {
  normalizePagination,

  /**
   * Fetch paginated & filtered products list directly from database API
   */
  async getProducts(params = {}) {
    const response = await api.get('/products', { params });
    const resData = response.data?.data || {};
    const products = Array.isArray(resData.products) ? resData.products : [];
    return {
      ...response.data,
      data: {
        ...resData,
        products,
        brands: Array.isArray(resData.brands) ? resData.brands : [],
        pagination: normalizePagination(
          resData.pagination,
          products.length,
          params.page || 1,
          params.limit || 12
        ),
      },
    };
  },

  /**
   * Fetch top featured & bestseller products from database API
   */
  async getFeaturedProducts() {
    const response = await api.get('/products/featured');
    return response.data;
  },

  /**
   * Fetch single product details by ID or Slug or Product Code from database API
   */
  async getProductByIdOrSlug(idOrSlug) {
    const response = await api.get(`/products/${encodeURIComponent(idOrSlug)}`);
    return response.data;
  },

  /**
   * Fetch all active categories from database API
   */
  async getCategories() {
    const response = await api.get('/categories');
    return response.data;
  },

  /**
   * Admin: Create product in database
   */
  async createProduct(productData) {
    const response = await api.post('/products', productData);
    return response.data;
  },

  /**
   * Admin: Update product in database
   */
  async updateProduct(id, productData) {
    const response = await api.put(`/products/${encodeURIComponent(id)}`, productData);
    return response.data;
  },

  /**
   * Admin: Delete product in database
   */
  async deleteProduct(id) {
    const response = await api.delete(`/products/${encodeURIComponent(id)}`);
    return response.data;
  },

  /**
   * Admin: Upload product images in database
   */
  async uploadProductImages(id, formData) {
    const response = await api.post(`/products/${encodeURIComponent(id)}/images`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  /**
   * Admin: Delete product image in database
   */
  async deleteProductImage(productId, imageId) {
    const response = await api.delete(
      `/products/${encodeURIComponent(productId)}/images/${encodeURIComponent(imageId)}`
    );
    return response.data;
  },
};

export default productService;
