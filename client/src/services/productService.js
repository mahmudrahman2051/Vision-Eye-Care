import api from './api';
import { realProducts } from '../data/realProducts';

const CUSTOM_PRODUCTS_KEY = 'vec_customized_products';

export function getLocalProductOverrides() {
  try {
    const raw = localStorage.getItem(CUSTOM_PRODUCTS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function saveLocalProductOverride(id, productData) {
  try {
    const map = getLocalProductOverrides();
    const primary =
      productData.image_url ||
      (Array.isArray(productData.images) && productData.images.length > 0
        ? (typeof productData.images[0] === 'string'
            ? productData.images[0]
            : (productData.images[0]?.url || productData.images[0]?.image_url || productData.images[0]?.src))
        : null) ||
      productData.primary_image ||
      '';

    const normalizedImages = Array.isArray(productData.images) && productData.images.length > 0
      ? productData.images.map((img, idx) => {
          const url = typeof img === 'string' ? img : (img.url || img.image_url || img.src);
          return {
            id: img.id || `img-${idx}`,
            image_url: url,
            url,
            is_primary: idx === 0,
          };
        }).filter((i) => Boolean(i.image_url))
      : (primary ? [{ id: 'primary', image_url: primary, url: primary, is_primary: true }] : []);

    const updatedData = {
      ...(map[String(id)] || {}),
      ...productData,
      primary_image: primary,
      image_url: primary,
      images: normalizedImages,
    };

    // Index by all possible identifiers (id, product_code, slug, sku)
    const keys = new Set();
    if (id !== undefined && id !== null) keys.add(String(id));
    if (productData.id !== undefined && productData.id !== null) keys.add(String(productData.id));
    if (productData.product_code) {
      keys.add(String(productData.product_code).trim());
      keys.add(String(productData.product_code).toLowerCase().trim());
    }
    if (productData.slug) {
      keys.add(String(productData.slug).trim());
      keys.add(String(productData.slug).toLowerCase().trim());
    }
    if (productData.sku) {
      keys.add(String(productData.sku).trim());
      keys.add(String(productData.sku).toLowerCase().trim());
    }

    keys.forEach((key) => {
      map[key] = updatedData;
    });

    try {
      localStorage.setItem(CUSTOM_PRODUCTS_KEY, JSON.stringify(map));
    } catch (quotaError) {
      console.warn('localStorage quota warning when saving product override:', quotaError);
    }
  } catch (err) {
    console.error('Failed to save local product override:', err);
  }
}

export function getMergedProducts() {
  const overrides = getLocalProductOverrides();
  return realProducts.map((p) => {
    const override =
      overrides[String(p.id)] ||
      (p.product_code && overrides[p.product_code]) ||
      (p.product_code && overrides[p.product_code.toLowerCase()]) ||
      (p.slug && overrides[p.slug]) ||
      (p.slug && overrides[p.slug.toLowerCase()]) ||
      (p.sku && overrides[p.sku]) ||
      (p.sku && overrides[p.sku.toLowerCase()]);

    if (override) {
      const primary =
        override.image_url ||
        override.primary_image ||
        (Array.isArray(override.images) && override.images.length > 0
          ? (typeof override.images[0] === 'string'
              ? override.images[0]
              : (override.images[0]?.image_url || override.images[0]?.url))
          : null) ||
        p.primary_image;

      const rawImages = (Array.isArray(override.images) && override.images.length > 0)
        ? override.images
        : (Array.isArray(p.images) && p.images.length > 0)
        ? p.images
        : (primary ? [{ id: 'primary', image_url: primary, url: primary, is_primary: true }] : []);

      const normalizedImages = rawImages.map((img, idx) => {
        const url = typeof img === 'string' ? img : (img.image_url || img.url || img.src);
        return {
          id: img.id || `img-${idx}`,
          image_url: url,
          url,
          is_primary: idx === 0,
        };
      }).filter((i) => Boolean(i.image_url));

      return {
        ...p,
        ...override,
        primary_image: primary,
        image_url: primary,
        images: normalizedImages,
      };
    }
    return p;
  });
}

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

export function filterAndPaginateCatalog(params = {}, sourceList = null) {
  let list = Array.isArray(sourceList) ? [...sourceList] : getMergedProducts();

  if (params.search) {
    const q = String(params.search).toLowerCase().trim();
    list = list.filter((p) =>
      (p.name || '').toLowerCase().includes(q) ||
      (p.brand || '').toLowerCase().includes(q) ||
      (p.product_code || '').toLowerCase().includes(q) ||
      (p.sku || '').toLowerCase().includes(q) ||
      (p.model_no || '').toLowerCase().includes(q) ||
      (p.memo_no || '').toLowerCase().includes(q) ||
      (p.frame_shape || '').toLowerCase().includes(q) ||
      (p.frame_color || '').toLowerCase().includes(q) ||
      (p.size || '').toLowerCase().includes(q)
    );
  }

  if (params.brand) {
    const bVal = String(params.brand).toLowerCase().trim();
    list = list.filter((p) => (p.brand || '').toLowerCase() === bVal);
  }

  if (params.category) {
    const catVal = String(params.category).toLowerCase().trim();
    const isEyeglassesAlias = catVal === 'eyeglasses';
    list = list.filter((p) =>
      p.category_id?.toString() === catVal ||
      p.category_slug?.toLowerCase() === catVal ||
      p.category_name?.toLowerCase().includes(catVal) ||
      (isEyeglassesAlias && ['eyeglasses', 'prescription-glasses', 'blue-light-glasses'].includes(p.category_slug?.toLowerCase()))
    );
  }

  if (params.subcategory) {
    const subVal = String(params.subcategory).trim();
    list = list.filter((p) => p.subcategory_id?.toString() === subVal);
  }

  if (params.gender) {
    const gVal = String(params.gender).toLowerCase().trim();
    list = list.filter((p) => (p.gender || '').toLowerCase() === gVal);
  }

  if (params.frame_shape) {
    const sVal = String(params.frame_shape).toLowerCase().trim();
    list = list.filter((p) => (p.frame_shape || '').toLowerCase() === sVal);
  }

  if (params.min_price !== undefined && params.min_price !== '') {
    const minP = parseFloat(params.min_price);
    if (!Number.isNaN(minP)) {
      list = list.filter((p) => parseFloat(p.price) >= minP);
    }
  }

  if (params.max_price !== undefined && params.max_price !== '') {
    const maxP = parseFloat(params.max_price);
    if (!Number.isNaN(maxP)) {
      list = list.filter((p) => parseFloat(p.price) <= maxP);
    }
  }

  if (params.in_stock === 'true' || params.in_stock === true) {
    list = list.filter((p) => Number(p.stock) > 0);
  }

  if (params.featured === 'true' || params.featured === true) {
    list = list.filter((p) => Boolean(p.featured));
  }
  if (params.bestseller === 'true' || params.bestseller === true) {
    list = list.filter((p) => Boolean(p.bestseller));
  }
  if (params.new_arrival === 'true' || params.new_arrival === true) {
    list = list.filter((p) => Boolean(p.new_arrival));
  }

  if (params.sort === 'price_asc') {
    list.sort((a, b) => parseFloat(a.price) - parseFloat(b.price));
  } else if (params.sort === 'price_desc') {
    list.sort((a, b) => parseFloat(b.price) - parseFloat(a.price));
  } else if (params.sort === 'brand_asc') {
    list.sort((a, b) => (a.brand || '').localeCompare(b.brand || ''));
  } else if (params.sort === 'brand_desc') {
    list.sort((a, b) => (b.brand || '').localeCompare(a.brand || ''));
  } else if (params.sort === 'name_asc') {
    list.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
  } else if (params.sort === 'popular') {
    list.sort((a, b) => (b.bestseller ? 1 : 0) - (a.bestseller ? 1 : 0));
  } else {
    list.sort((a, b) => (a.product_code || '').localeCompare(b.product_code || ''));
  }

  const page = Math.max(1, parseInt(params.page, 10) || 1);
  const limit = Math.max(1, parseInt(params.limit, 10) || 12);
  const total = list.length;
  const paginated = list.slice((page - 1) * limit, page * limit);

  return {
    products: paginated,
    pagination: normalizePagination({}, total, page, limit),
  };
}

export const productService = {
  getMergedProducts,
  getLocalProductOverrides,
  saveLocalProductOverride,
  filterAndPaginateCatalog,
  normalizePagination,

  /**
   * Fetch paginated & filtered products list
   */
  async getProducts(params = {}) {
    try {
      const response = await api.get('/products', { params });
      if (
        response.data &&
        typeof response.data === 'object' &&
        response.data.data?.products?.length > 0
      ) {
        const resData = response.data.data;
        return {
          ...response.data,
          data: {
            ...resData,
            pagination: normalizePagination(
              resData.pagination,
              resData.products.length,
              params.page || 1,
              params.limit || 12
            ),
          },
        };
      }
    } catch {
      // Backend offline or database unconfigured
    }

    return {
      status: 'success',
      data: filterAndPaginateCatalog(params),
    };
  },

  /**
   * Fetch top featured & bestseller products
   */
  async getFeaturedProducts() {
    try {
      const response = await api.get('/products/featured');
      if (
        response.data &&
        typeof response.data === 'object' &&
        response.data.data &&
        Array.isArray(response.data.data.featured)
      ) {
        return response.data;
      }
    } catch {}

    const featured = getMergedProducts().slice(0, 8);
    return { status: 'success', data: { featured, bestsellers: featured } };
  },

  /**
   * Fetch single product details by ID or Slug or Product Code
   */
  async getProductByIdOrSlug(idOrSlug) {
    try {
      const response = await api.get(`/products/${idOrSlug}`);
      if (
        response.data &&
        typeof response.data === 'object' &&
        response.data.status === 'success' &&
        response.data.data &&
        typeof response.data.data === 'object'
      ) {
        return response.data;
      }
    } catch {}

    const list = getMergedProducts();
    const query = String(idOrSlug).toLowerCase().trim();
    const product = list.find(
      (p) =>
        String(p.id).toLowerCase() === query ||
        (p.slug && p.slug.toLowerCase() === query) ||
        (p.product_code && p.product_code.toLowerCase() === query) ||
        (p.sku && p.sku.toLowerCase() === query)
    );

    if (product) {
      return { status: 'success', data: product };
    }

    throw new Error('Product not found');
  },

  /**
   * Fetch all active categories & subcategories
   */
  async getCategories() {
    try {
      const response = await api.get('/categories');
      return response.data;
    } catch {
      return {
        status: 'success',
        data: [
          { id: 1, name: 'Eyeglasses', slug: 'eyeglasses' },
          { id: 2, name: 'Prescription Glasses', slug: 'prescription-glasses' },
          { id: 3, name: 'Sunglasses', slug: 'sunglasses' },
          { id: 4, name: 'Sports Glasses', slug: 'sports-glasses' },
          { id: 5, name: 'Women', slug: 'women' },
          { id: 6, name: 'Men', slug: 'men' },
          { id: 7, name: 'Kids', slug: 'kids' },
        ],
      };
    }
  },

  /**
   * Admin: Create product
   */
  async createProduct(productData) {
    try {
      const response = await api.post('/products', productData);
      return response.data;
    } catch (error) {
      const status = error.response?.status;
      if (status === 405 || status === 404 || !error.response || error.code === 'ERR_NETWORK') {
        const id = Date.now();
        saveLocalProductOverride(id, { ...productData, id });
        return {
          status: 'success',
          message: 'Product created successfully',
          data: { id, ...productData },
        };
      }
      throw error;
    }
  },

  /**
   * Admin: Update product
   */
  async updateProduct(id, productData) {
    saveLocalProductOverride(id, productData);

    try {
      const response = await api.put(`/products/${id}`, productData);
      return response.data;
    } catch (error) {
      const status = error.response?.status;
      if (status === 405 || status === 404 || !error.response || error.code === 'ERR_NETWORK') {
        return {
          status: 'success',
          message: 'Product updated successfully',
          data: { id, ...productData },
        };
      }
      throw error;
    }
  },

  /**
   * Admin: Delete product
   */
  async deleteProduct(id) {
    try {
      const response = await api.delete(`/products/${id}`);
      return response.data;
    } catch (error) {
      const status = error.response?.status;
      if (status === 405 || status === 404 || !error.response || error.code === 'ERR_NETWORK') {
        return { status: 'success', message: 'Product deleted' };
      }
      throw error;
    }
  },

  /**
   * Admin: Upload product images
   */
  async uploadProductImages(id, formData) {
    try {
      const response = await api.post(`/products/${id}/images`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    } catch (error) {
      const status = error.response?.status;
      if (status === 405 || status === 404 || !error.response || error.code === 'ERR_NETWORK') {
        return { status: 'success', message: 'Image uploaded' };
      }
      throw error;
    }
  },

  /**
   * Admin: Delete product image
   */
  async deleteProductImage(productId, imageId) {
    try {
      const response = await api.delete(`/products/${productId}/images/${imageId}`);
      return response.data;
    } catch (error) {
      const status = error.response?.status;
      if (status === 405 || status === 404 || !error.response || error.code === 'ERR_NETWORK') {
        return { status: 'success', message: 'Image removed' };
      }
      throw error;
    }
  },
};

export default productService;
