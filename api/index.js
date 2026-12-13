import { neon } from '@neondatabase/serverless';

export const config = {
  api: {
    bodyParser: {
      sizeLimit: '15mb',
    },
    responseLimit: '15mb',
  },
};

const DATABASE_URL =
  process.env.DATABASE_URL ||
  process.env.POSTGRES_URL ||
  process.env.POSTGRES_PRISMA_URL ||
  process.env.NEON_DATABASE_URL;

const sql = DATABASE_URL ? neon(DATABASE_URL) : null;

// Query helper that surfaces DB connectivity errors rather than faking empty results
async function safeQuery(queryString, params = []) {
  if (!sql) {
    const err = new Error('DATABASE_URL is not configured.');
    err.statusCode = 503;
    throw err;
  }
  return await sql.query(queryString, params);
}

// Dynamic password verification helper (Zero top-level dependencies)
async function getBcrypt() {
  const bcryptModule = await import('bcryptjs');
  return bcryptModule.default?.default || bcryptModule.default || bcryptModule;
}

async function verifyPassword(password, hash) {
  if (!password || !hash) return false;
  try {
    const bcrypt = await getBcrypt();
    if (typeof bcrypt.compare === 'function') {
      return await bcrypt.compare(password, hash);
    }
  } catch (err) {
    console.error('Password verification error:', err);
  }
  return false;
}

async function hashPassword(password) {
  const bcrypt = await getBcrypt();
  return await bcrypt.hash(password, 10);
}

function getRequestUserId(req) {
  const authHeader = req.headers?.authorization || '';
  const token = authHeader.replace(/^Bearer\s+/i, '').trim();
  if (token && token.startsWith('vec_token_')) {
    const parts = token.split('_');
    const userId = parseInt(parts[2], 10);
    return Number.isFinite(userId) && userId > 0 ? userId : null;
  }
  return null;
}

function toSlug(val = '') {
  return String(val)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');
}

// Never expose wholesale_price on public or storefront API responses
function sanitizeProduct(product) {
  if (!product || typeof product !== 'object') return product;
  const { wholesale_price: _wholesalePrice, ...clean } = product;
  return clean;
}

// Helper to send json
function sendJson(res, statusCode, data) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(data));
}

// Helper to safely parse incoming request body
async function getBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body);
    } catch {
      return {};
    }
  }
  return new Promise((resolve) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        resolve({});
      }
    });
  });
}

export default async function handler(req, res) {
  // CORS Headers
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, Authorization'
  );

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const url = new URL(req.url, `https://${req.headers.host || 'localhost'}`);
  let pathname = url.pathname.replace(/^\/api/, '');
  if (!pathname.startsWith('/')) pathname = '/' + pathname;
  const segments = pathname.split('/').filter(Boolean);

  const route0 = segments[0] || '';
  const route1 = segments[1] || '';
  const route2 = segments[2] || '';

  try {
    // ------------------------------------------------------------------------
    // HEALTH CHECK
    // ------------------------------------------------------------------------
    if (route0 === 'health') {
      let dbConnected = false;
      if (sql) {
        try {
          await sql.query('SELECT 1 AS ok');
          dbConnected = true;
        } catch (err) {
          console.error('Database health ping failed:', err.message);
        }
      }
      return sendJson(res, 200, {
        status: 'success',
        message: 'Vision Eye Care Neon Serverless API Online',
        database_connected: dbConnected,
        timestamp: new Date().toISOString(),
      });
    }

    // Require active Neon DB connection for every operational endpoint
    if (!sql) {
      return sendJson(res, 503, {
        status: 'fail',
        code: 'DB_NOT_CONNECTED',
        message:
          'Database connection is not yet configured. Please set the DATABASE_URL environment variable in your Vercel Project Settings.',
      });
    }

    // ------------------------------------------------------------------------
    // MARQUEE TICKER (Public & General Endpoints)
    // ------------------------------------------------------------------------
    if (route0 === 'ticker') {
      // GET /api/ticker/coupon - Coupon Marquee Ticker Settings
      if (route1 === 'coupon') {
        if (req.method === 'GET') {
          let data = null;
          const rows = await safeQuery("SELECT value FROM site_settings WHERE key = 'coupon_ticker' LIMIT 1");
          if (rows.length > 0 && rows[0].value) {
            try {
              data = JSON.parse(rows[0].value);
            } catch {}
          }
          return sendJson(res, 200, { status: 'success', data });
        }
        if (req.method === 'PUT' || req.method === 'POST') {
          if (!sql) return sendJson(res, 503, { status: 'fail', message: 'DATABASE_URL is not configured.' });
          const body = await getBody(req);
          await sql.query(
            `INSERT INTO site_settings (key, value, category, label, updated_at)
             VALUES ('coupon_ticker', $1, 'marquee', 'Coupon Marquee Ticker Settings', NOW())
             ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
            [JSON.stringify(body)]
          );
          return sendJson(res, 200, {
            status: 'success',
            message: 'Coupon ticker settings saved successfully in database!',
            data: body,
          });
        }
      }

      // GET /api/ticker - Main Announcement Marquee Ticker Settings
      if (!route1 && req.method === 'GET') {
        let data = null;
        const rows = await safeQuery("SELECT value FROM site_settings WHERE key = 'marquee_ticker' LIMIT 1");
        if (rows.length > 0 && rows[0].value) {
          try {
            data = JSON.parse(rows[0].value);
          } catch {}
        }
        return sendJson(res, 200, { status: 'success', data });
      }

      // PUT /api/ticker - Main Announcement Marquee Ticker Update
      if (!route1 && (req.method === 'PUT' || req.method === 'POST')) {
        if (!sql) return sendJson(res, 503, { status: 'fail', message: 'DATABASE_URL is not configured.' });
        const body = await getBody(req);
        await sql.query(
          `INSERT INTO site_settings (key, value, category, label, updated_at)
           VALUES ('marquee_ticker', $1, 'marquee', 'Marquee Announcement Ticker Settings', NOW())
           ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
          [JSON.stringify(body)]
        );
        return sendJson(res, 200, {
          status: 'success',
          message: 'Main announcement ticker saved successfully in database!',
          data: body,
        });
      }
    }

    // ------------------------------------------------------------------------
    // COUPONS (Public & Validation)
    // ------------------------------------------------------------------------
    if (route0 === 'coupons') {
      // POST /api/coupons/validate - Validate coupon code
      if (route1 === 'validate' && req.method === 'POST') {
        const body = await getBody(req);
        const code = (body.code || '').trim().toUpperCase();
        const amount = parseFloat(body.amount || 0);

        const rows = await safeQuery('SELECT * FROM coupons WHERE UPPER(code) = $1 LIMIT 1', [code]);
        if (rows.length === 0) {
          return sendJson(res, 400, {
            status: 'fail',
            message: `Coupon code "${code}" is invalid or does not exist.`,
          });
        }

        const coupon = rows[0];
        if (!coupon.is_active) {
          return sendJson(res, 400, {
            status: 'fail',
            message: `Coupon code "${code}" is currently inactive.`,
          });
        }

        const minOrder = parseFloat(coupon.min_order_amount || 0);
        if (minOrder > 0 && amount < minOrder) {
          return sendJson(res, 400, {
            status: 'fail',
            message: `Minimum order amount of ৳${minOrder.toLocaleString()} required for code "${coupon.code}". (Cart total: ৳${amount.toLocaleString()})`,
          });
        }

        let discount_amount = 0;
        const val = parseFloat(coupon.discount_value || 0);
        if (coupon.discount_type === 'percentage') {
          discount_amount = Math.round((amount * val) / 100);
          const maxDiscount = parseFloat(coupon.max_discount || 0);
          if (maxDiscount > 0 && discount_amount > maxDiscount) {
            discount_amount = maxDiscount;
          }
        } else {
          discount_amount = Math.min(val, amount);
        }

        return sendJson(res, 200, {
          status: 'success',
          data: {
            code: coupon.code,
            discount_amount,
            discount_type: coupon.discount_type,
            discount_value: coupon.discount_value,
            description: coupon.description,
            min_order_amount: coupon.min_order_amount,
          },
        });
      }

      // GET /api/coupons - List active coupons for public tickers and cart
      if (req.method === 'GET') {
        const coupons = await safeQuery('SELECT * FROM coupons WHERE is_active = true ORDER BY id ASC');
        return sendJson(res, 200, { status: 'success', data: coupons });
      }
    }

    // ------------------------------------------------------------------------
    // BANNERS (Public & Homepage)
    // ------------------------------------------------------------------------
    if (route0 === 'banners') {
      if (req.method === 'GET') {
        const rows = await safeQuery("SELECT value FROM site_settings WHERE key = 'banners_config' LIMIT 1");
        if (rows.length > 0 && rows[0].value) {
          try {
            return sendJson(res, 200, { status: 'success', data: JSON.parse(rows[0].value) });
          } catch {}
        }
        // Fallback to active banners from banners table
        const bannerRows = await safeQuery('SELECT * FROM banners WHERE is_active = true ORDER BY sort_order ASC');
        return sendJson(res, 200, {
          status: 'success',
          data: {
            heroBanners: bannerRows.filter((b) => b.section === 'hero').map((b) => ({
              id: b.id,
              src: b.image_url,
              title: b.title,
              subtitle: b.subtitle,
              badge: b.badge,
              ctaText: b.cta_text,
              ctaLink: b.cta_link,
            })),
            promoBanners: bannerRows.filter((b) => b.section !== 'hero').map((b) => ({
              id: b.id,
              image: b.image_url,
              title: b.title,
              link: b.cta_link,
              enabled: b.is_active,
            })),
          },
        });
      }
    }

    // ------------------------------------------------------------------------
    // ADMIN ENDPOINTS
    // ------------------------------------------------------------------------
    if (route0 === 'admin') {
      // ADMIN MAIN ANNOUNCEMENT TICKER: GET & PUT /api/admin/ticker
      if (route1 === 'ticker') {
        if (req.method === 'GET') {
          let data = null;
          const rows = await safeQuery("SELECT value FROM site_settings WHERE key = 'marquee_ticker' LIMIT 1");
          if (rows.length > 0 && rows[0].value) {
            try {
              data = JSON.parse(rows[0].value);
            } catch {}
          }
          return sendJson(res, 200, { status: 'success', data });
        }
        if (req.method === 'PUT' || req.method === 'POST') {
          if (!sql) return sendJson(res, 503, { status: 'fail', message: 'DATABASE_URL is not configured.' });
          const body = await getBody(req);
          await sql.query(
            `INSERT INTO site_settings (key, value, category, label, updated_at)
             VALUES ('marquee_ticker', $1, 'marquee', 'Marquee Announcement Ticker Settings', NOW())
             ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
            [JSON.stringify(body)]
          );
          return sendJson(res, 200, {
            status: 'success',
            message: 'Main announcement ticker saved successfully in database!',
            data: body,
          });
        }
      }

      // ADMIN COUPON TICKER: GET & PUT /api/admin/coupon-ticker
      if (route1 === 'coupon-ticker') {
        if (req.method === 'GET') {
          let data = null;
          const rows = await safeQuery("SELECT value FROM site_settings WHERE key = 'coupon_ticker' LIMIT 1");
          if (rows.length > 0 && rows[0].value) {
            try {
              data = JSON.parse(rows[0].value);
            } catch {}
          }
          return sendJson(res, 200, { status: 'success', data });
        }
        if (req.method === 'PUT' || req.method === 'POST') {
          if (!sql) return sendJson(res, 503, { status: 'fail', message: 'DATABASE_URL is not configured.' });
          const body = await getBody(req);
          await sql.query(
            `INSERT INTO site_settings (key, value, category, label, updated_at)
             VALUES ('coupon_ticker', $1, 'marquee', 'Coupon Marquee Ticker Settings', NOW())
             ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
            [JSON.stringify(body)]
          );
          return sendJson(res, 200, {
            status: 'success',
            message: 'Coupon ticker settings saved successfully in database!',
            data: body,
          });
        }
      }

      // ADMIN HOMEPAGE BANNERS: GET & PUT /api/admin/banners
      if (route1 === 'banners') {
        if (req.method === 'GET') {
          const rows = await safeQuery("SELECT value FROM site_settings WHERE key = 'banners_config' LIMIT 1");
          let data = null;
          if (rows.length > 0 && rows[0].value) {
            try {
              data = JSON.parse(rows[0].value);
            } catch {}
          }
          return sendJson(res, 200, { status: 'success', data });
        }
        if (req.method === 'PUT' || req.method === 'POST') {
          if (!sql) return sendJson(res, 503, { status: 'fail', message: 'DATABASE_URL is not configured.' });
          const body = await getBody(req);
          await sql.query(
            `INSERT INTO site_settings (key, value, category, label, updated_at)
             VALUES ('banners_config', $1, 'banners', 'Homepage Banners Configuration', NOW())
             ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
            [JSON.stringify(body)]
          );
          return sendJson(res, 200, {
            status: 'success',
            message: 'Banners updated successfully in database!',
            data: body,
          });
        }
      }

      // ADMIN COUPONS: /api/admin/coupons
      if (route1 === 'coupons') {
        // GET /api/admin/coupons - List all coupons
        if (!route2 && req.method === 'GET') {
          const coupons = await safeQuery('SELECT * FROM coupons ORDER BY id ASC');
          return sendJson(res, 200, { status: 'success', data: coupons });
        }

        // POST /api/admin/coupons - Create coupon
        if (!route2 && req.method === 'POST') {
          if (!sql) return sendJson(res, 503, { status: 'fail', message: 'DATABASE_URL is not configured.' });
          const body = await getBody(req);
          const rows = await sql.query(
            `INSERT INTO coupons (
              code, description, discount_type, discount_value, min_order_amount,
              max_discount, usage_limit, used_count, is_active, created_at, updated_at
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, 0, $8, NOW(), NOW())
            RETURNING *`,
            [
              (body.code || '').trim().toUpperCase(),
              body.description || '',
              body.discount_type || 'percentage',
              parseFloat(body.discount_value || 0),
              parseFloat(body.min_order_amount || 0),
              body.max_discount ? parseFloat(body.max_discount) : null,
              body.usage_limit ? parseInt(body.usage_limit, 10) : null,
              body.is_active !== undefined ? Boolean(body.is_active) : true,
            ]
          );
          return sendJson(res, 201, {
            status: 'success',
            message: 'Coupon created successfully in database!',
            data: rows[0],
          });
        }

        // PUT /api/admin/coupons/:id - Update coupon
        if (route2 && req.method === 'PUT') {
          if (!sql) return sendJson(res, 503, { status: 'fail', message: 'DATABASE_URL is not configured.' });
          const couponId = parseInt(route2, 10);
          const body = await getBody(req);
          const rows = await sql.query(
            `UPDATE coupons SET
              code = COALESCE($1, code),
              description = COALESCE($2, description),
              discount_type = COALESCE($3, discount_type),
              discount_value = COALESCE($4, discount_value),
              min_order_amount = COALESCE($5, min_order_amount),
              max_discount = $6,
              usage_limit = $7,
              is_active = COALESCE($8, is_active),
              updated_at = NOW()
             WHERE id = $9 RETURNING *`,
            [
              body.code ? body.code.trim().toUpperCase() : null,
              body.description !== undefined ? body.description : null,
              body.discount_type || null,
              body.discount_value !== undefined ? parseFloat(body.discount_value) : null,
              body.min_order_amount !== undefined ? parseFloat(body.min_order_amount) : null,
              body.max_discount !== undefined ? (body.max_discount ? parseFloat(body.max_discount) : null) : null,
              body.usage_limit !== undefined ? (body.usage_limit ? parseInt(body.usage_limit, 10) : null) : null,
              body.is_active !== undefined ? Boolean(body.is_active) : null,
              couponId,
            ]
          );
          return sendJson(res, 200, {
            status: 'success',
            message: 'Coupon updated successfully in database!',
            data: rows[0],
          });
        }

        // DELETE /api/admin/coupons/:id - Delete coupon
        if (route2 && req.method === 'DELETE') {
          if (!sql) return sendJson(res, 503, { status: 'fail', message: 'DATABASE_URL is not configured.' });
          const couponId = parseInt(route2, 10);
          await sql.query('DELETE FROM coupons WHERE id = $1', [couponId]);
          return sendJson(res, 200, {
            status: 'success',
            message: 'Coupon deleted successfully from database!',
          });
        }
      }

      // ADMIN DASHBOARD: GET /api/admin/dashboard
      if (route1 === 'dashboard') {
        const orderCountRes = await safeQuery('SELECT COUNT(*) as count, COALESCE(SUM(total), 0) as revenue FROM orders');
        const pendingCountRes = await safeQuery("SELECT COUNT(*) as count FROM orders WHERE order_status = 'pending'");
        const userCountRes = await safeQuery('SELECT COUNT(*) as count FROM users');
        const productCountRes = await safeQuery('SELECT COUNT(*) as count FROM products');
        const lowStockRes = await safeQuery('SELECT COUNT(*) as count FROM products WHERE stock <= COALESCE(low_stock_threshold, 1)');
        const recentOrders = await safeQuery('SELECT * FROM orders ORDER BY id DESC LIMIT 10');

        const totalOrders = parseInt(orderCountRes[0]?.count || 0, 10);
        const totalRevenue = parseFloat(orderCountRes[0]?.revenue || 0);
        const pendingOrders = parseInt(pendingCountRes[0]?.count || 0, 10);
        const totalCustomers = parseInt(userCountRes[0]?.count || 0, 10);
        const totalProducts = parseInt(productCountRes[0]?.count || 0, 10);
        const lowStockCount = parseInt(lowStockRes[0]?.count || 0, 10);

        return sendJson(res, 200, {
          status: 'success',
          data: {
            summary: {
              total_sales: totalRevenue,
              total_orders: totalOrders,
              total_customers: totalCustomers,
              total_products: totalProducts,
              low_stock_count: lowStockCount,
              pending_orders_count: pendingOrders,
            },
            metrics: {
              totalOrders,
              totalRevenue,
              pendingOrders,
              totalProducts,
            },
            recentOrders,
            recent_orders: recentOrders,
          },
        });
      }

      // ADMIN ORDERS: GET /api/admin/orders & PUT /api/admin/orders/:id/status
      if (route1 === 'orders') {
        if (route2 && segments[3] === 'status' && req.method === 'PUT') {
          const orderId = parseInt(route2, 10);
          const body = await getBody(req);
          const rows = await sql.query(
            `UPDATE orders SET
              order_status = COALESCE($1, order_status),
              payment_status = COALESCE($2, payment_status),
              updated_at = NOW()
             WHERE id = $3
             RETURNING *`,
            [body.order_status || null, body.payment_status || null, orderId]
          );
          if (rows.length === 0) {
            return sendJson(res, 404, { status: 'fail', message: 'Order not found' });
          }
          return sendJson(res, 200, { status: 'success', data: rows[0] });
        }

        const search = url.searchParams.get('search') || '';
        const orderStatus = url.searchParams.get('order_status') || '';
        const page = Math.max(1, parseInt(url.searchParams.get('page'), 10) || 1);
        const limit = Math.max(1, parseInt(url.searchParams.get('limit'), 10) || 15);

        let where = 'WHERE 1=1';
        const params = [];
        let pIdx = 1;
        if (search) {
          where += ` AND (order_number ILIKE $${pIdx} OR shipping_name ILIKE $${pIdx} OR shipping_phone ILIKE $${pIdx})`;
          params.push(`%${search}%`);
          pIdx++;
        }
        if (orderStatus) {
          where += ` AND order_status = $${pIdx}`;
          params.push(orderStatus);
          pIdx++;
        }

        const countRes = await safeQuery(`SELECT COUNT(*) AS total FROM orders ${where}`, params);
        const total = parseInt(countRes[0]?.total || 0, 10);
        const orders = await safeQuery(
          `SELECT * FROM orders ${where} ORDER BY id DESC LIMIT $${pIdx} OFFSET $${pIdx + 1}`,
          [...params, limit, (page - 1) * limit]
        );
        return sendJson(res, 200, {
          status: 'success',
          data: {
            orders,
            pagination: {
              total,
              page,
              limit,
              total_pages: Math.ceil(total / limit) || 1,
            },
          },
        });
      }

      // ADMIN CATEGORIES: GET, POST, PUT /:id, DELETE /:id
      if (route1 === 'categories') {
        if (!route2 && req.method === 'GET') {
          const cats = await safeQuery(
            `SELECT c.*, COUNT(p.id)::int AS product_count
             FROM categories c
             LEFT JOIN products p ON p.category_id = c.id
             GROUP BY c.id
             ORDER BY c.sort_order ASC, c.id ASC`
          );
          const subs = await safeQuery('SELECT * FROM subcategories ORDER BY sort_order ASC, id ASC');
          const enriched = cats.map((c) => ({
            ...c,
            subcategories: subs.filter((s) => s.category_id === c.id),
          }));
          return sendJson(res, 200, { status: 'success', data: enriched });
        }

        if (!route2 && req.method === 'POST') {
          const body = await getBody(req);
          const name = (body.name || '').trim();
          if (!name) {
            return sendJson(res, 400, { status: 'fail', message: 'Category name is required.' });
          }
          const slug = toSlug(body.slug || name);
          const sortOrder = body.sort_order !== undefined && body.sort_order !== '' ? parseInt(body.sort_order, 10) : 0;
          const isActive = body.is_active !== undefined ? Boolean(body.is_active) : true;
          try {
            const rows = await sql.query(
              `INSERT INTO categories (name, slug, description, image_url, sort_order, is_active, created_at, updated_at)
               VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW())
               RETURNING *`,
              [name, slug, body.description || '', body.image_url || null, sortOrder, isActive]
            );
            return sendJson(res, 201, { status: 'success', data: rows[0] });
          } catch (err) {
            if (err?.code === '23505') {
              return sendJson(res, 400, { status: 'fail', message: 'Category name or slug already exists.' });
            }
            throw err;
          }
        }

        if (route2 && req.method === 'PUT') {
          const catId = parseInt(route2, 10);
          const body = await getBody(req);
          const hasImageField = body.image_url !== undefined;
          try {
            const rows = await sql.query(
              `UPDATE categories SET
                name = COALESCE($1, name),
                slug = COALESCE($2, slug),
                description = COALESCE($3, description),
                image_url = CASE WHEN $7::boolean THEN $4 ELSE image_url END,
                sort_order = COALESCE($5, sort_order),
                is_active = COALESCE($6, is_active),
                updated_at = NOW()
               WHERE id = $8
               RETURNING *`,
              [
                body.name ? body.name.trim() : null,
                body.slug ? toSlug(body.slug) : null,
                body.description !== undefined ? body.description : null,
                hasImageField ? (body.image_url || null) : null,
                body.sort_order !== undefined && body.sort_order !== '' ? parseInt(body.sort_order, 10) : null,
                body.is_active !== undefined ? Boolean(body.is_active) : null,
                hasImageField,
                catId,
              ]
            );
            if (rows.length === 0) {
              return sendJson(res, 404, { status: 'fail', message: 'Category not found.' });
            }
            const updatedCat = rows[0];
            if (hasImageField) {
              try {
                const cfgRows = await safeQuery(
                  "SELECT value FROM site_settings WHERE key = 'banners_config' LIMIT 1"
                );
                if (cfgRows.length > 0 && cfgRows[0].value) {
                  const cfg = JSON.parse(cfgRows[0].value);
                  if (Array.isArray(cfg.topCategories)) {
                    let touched = false;
                    cfg.topCategories = cfg.topCategories.map((card) => {
                      const matches =
                        Number(card.categoryId) === updatedCat.id ||
                        card.id === updatedCat.slug ||
                        card.id === `${updatedCat.slug}-eyewear` ||
                        (card.link || '').includes(`category=${updatedCat.slug}`) ||
                        (card.link || '').includes(`gender=${updatedCat.slug}`);
                      if (!matches) return card;
                      touched = true;
                      return {
                        ...card,
                        categoryId: updatedCat.id,
                        image: updatedCat.image_url || '',
                        fit: updatedCat.image_url?.startsWith('data:image')
                          ? 'cover'
                          : card.fit || 'cover',
                      };
                    });
                    if (touched) {
                      await sql.query(
                        `UPDATE site_settings SET value = $1, updated_at = NOW() WHERE key = 'banners_config'`,
                        [JSON.stringify(cfg)]
                      );
                    }
                  }
                }
              } catch (syncErr) {
                console.warn('banners_config category image sync skipped:', syncErr.message);
              }
            }
            return sendJson(res, 200, { status: 'success', data: updatedCat });
          } catch (err) {
            if (err?.code === '23505') {
              return sendJson(res, 400, { status: 'fail', message: 'Category name or slug already exists.' });
            }
            throw err;
          }
        }

        if (route2 && req.method === 'DELETE') {
          const catId = parseInt(route2, 10);
          const refRes = await safeQuery('SELECT COUNT(*)::int AS cnt FROM products WHERE category_id = $1', [catId]);
          if ((refRes[0]?.cnt || 0) > 0) {
            return sendJson(res, 400, {
              status: 'fail',
              message: 'Cannot delete category containing products.',
            });
          }
          await sql.query('DELETE FROM subcategories WHERE category_id = $1', [catId]);
          await sql.query('DELETE FROM categories WHERE id = $1', [catId]);
          return sendJson(res, 200, { status: 'success', message: 'Category deleted.' });
        }
      }

      // ADMIN SUBCATEGORIES: POST, PUT /:id, DELETE /:id
      if (route1 === 'subcategories') {
        if (!route2 && req.method === 'POST') {
          const body = await getBody(req);
          const name = (body.name || '').trim();
          const categoryId = parseInt(body.category_id, 10);
          if (!name || !categoryId) {
            return sendJson(res, 400, { status: 'fail', message: 'Category and subcategory name are required.' });
          }
          const slug = toSlug(body.slug || name);
          const sortOrder = body.sort_order !== undefined && body.sort_order !== '' ? parseInt(body.sort_order, 10) : 0;
          const rows = await sql.query(
            `INSERT INTO subcategories (category_id, name, slug, description, sort_order, is_active, created_at, updated_at)
             VALUES ($1, $2, $3, $4, $5, true, NOW(), NOW())
             RETURNING *`,
            [categoryId, name, slug, body.description || '', sortOrder]
          );
          return sendJson(res, 201, { status: 'success', data: rows[0] });
        }

        if (route2 && req.method === 'PUT') {
          const subId = parseInt(route2, 10);
          const body = await getBody(req);
          const rows = await sql.query(
            `UPDATE subcategories SET
              name = COALESCE($1, name),
              slug = COALESCE($2, slug),
              description = COALESCE($3, description),
              sort_order = COALESCE($4, sort_order),
              is_active = COALESCE($5, is_active),
              updated_at = NOW()
             WHERE id = $6
             RETURNING *`,
            [
              body.name ? body.name.trim() : null,
              body.slug ? toSlug(body.slug) : null,
              body.description !== undefined ? body.description : null,
              body.sort_order !== undefined && body.sort_order !== '' ? parseInt(body.sort_order, 10) : null,
              body.is_active !== undefined ? Boolean(body.is_active) : null,
              subId,
            ]
          );
          if (rows.length === 0) {
            return sendJson(res, 404, { status: 'fail', message: 'Subcategory not found.' });
          }
          return sendJson(res, 200, { status: 'success', data: rows[0] });
        }

        if (route2 && req.method === 'DELETE') {
          const subId = parseInt(route2, 10);
          await sql.query('UPDATE products SET subcategory_id = NULL WHERE subcategory_id = $1', [subId]);
          await sql.query('DELETE FROM subcategories WHERE id = $1', [subId]);
          return sendJson(res, 200, { status: 'success', message: 'Subcategory deleted.' });
        }
      }

      // ADMIN USERS: GET /api/admin/users & PUT /api/admin/users/:id/status | /:id/role
      if (route1 === 'users') {
        if (route2 && segments[3] === 'status' && req.method === 'PUT') {
          const userId = parseInt(route2, 10);
          const body = await getBody(req);
          const rows = await sql.query(
            `UPDATE users SET
              is_active = COALESCE($1, is_active),
              role = COALESCE($2, role),
              updated_at = NOW()
             WHERE id = $3
             RETURNING id, name, name AS full_name, email, phone, role, is_active, created_at`,
            [
              body.is_active !== undefined ? Boolean(body.is_active) : null,
              body.role && ['admin', 'customer'].includes(body.role) ? body.role : null,
              userId,
            ]
          );
          if (rows.length === 0) {
            return sendJson(res, 404, { status: 'fail', message: 'User not found.' });
          }
          return sendJson(res, 200, { status: 'success', data: rows[0] });
        }

        if (req.method === 'GET') {
          const search = url.searchParams.get('search') || '';
          const role = url.searchParams.get('role') || '';
          const page = Math.max(1, parseInt(url.searchParams.get('page'), 10) || 1);
          const limit = Math.max(1, parseInt(url.searchParams.get('limit'), 10) || 15);

          let where = 'WHERE 1=1';
          const params = [];
          let uIdx = 1;
          if (search) {
            where += ` AND (name ILIKE $${uIdx} OR email ILIKE $${uIdx} OR phone ILIKE $${uIdx})`;
            params.push(`%${search}%`);
            uIdx++;
          }
          if (role) {
            where += ` AND role = $${uIdx}`;
            params.push(role);
            uIdx++;
          }

          const countRes = await safeQuery(`SELECT COUNT(*) AS total FROM users ${where}`, params);
          const total = parseInt(countRes[0]?.total || 0, 10);
          const users = await safeQuery(
            `SELECT id, name, name AS full_name, email, phone, role, is_active, auth_provider, created_at
             FROM users ${where}
             ORDER BY id DESC LIMIT $${uIdx} OFFSET $${uIdx + 1}`,
            [...params, limit, (page - 1) * limit]
          );
          return sendJson(res, 200, {
            status: 'success',
            data: {
              users,
              pagination: {
                total,
                page,
                limit,
                total_pages: Math.ceil(total / limit) || 1,
              },
            },
          });
        }
      }

      // ADMIN REVIEWS: GET, PUT /:id/visibility, DELETE /:id
      if (route1 === 'reviews') {
        if (!route2 && req.method === 'GET') {
          const reviews = await safeQuery(
            `SELECT r.*, p.name AS product_name, u.name AS user_name, u.email AS user_email
             FROM reviews r
             LEFT JOIN products p ON r.product_id = p.id
             LEFT JOIN users u ON r.user_id = u.id
             ORDER BY r.created_at DESC, r.id DESC`
          );
          return sendJson(res, 200, { status: 'success', data: reviews });
        }
        if (route2 && segments[3] === 'visibility' && req.method === 'PUT') {
          const reviewId = parseInt(route2, 10);
          const body = await getBody(req);
          const rows = await sql.query(
            'UPDATE reviews SET is_visible = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
            [Boolean(body.is_visible), reviewId]
          );
          return sendJson(res, 200, { status: 'success', data: rows[0] || null });
        }
        if (route2 && req.method === 'DELETE') {
          await sql.query('DELETE FROM reviews WHERE id = $1', [parseInt(route2, 10)]);
          return sendJson(res, 200, { status: 'success', message: 'Review deleted.' });
        }
      }

      // ADMIN INQUIRIES: GET, PUT /:id/status, DELETE /:id
      if (route1 === 'inquiries') {
        if (!route2 && req.method === 'GET') {
          const rows = await safeQuery('SELECT * FROM contact_messages ORDER BY created_at DESC, id DESC');
          return sendJson(res, 200, { status: 'success', data: rows });
        }
        if (route2 && segments[3] === 'status' && req.method === 'PUT') {
          const body = await getBody(req);
          const rows = await sql.query(
            'UPDATE contact_messages SET is_read = $1 WHERE id = $2 RETURNING *',
            [Boolean(body.is_read), parseInt(route2, 10)]
          );
          return sendJson(res, 200, { status: 'success', data: rows[0] || null });
        }
        if (route2 && req.method === 'DELETE') {
          await sql.query('DELETE FROM contact_messages WHERE id = $1', [parseInt(route2, 10)]);
          return sendJson(res, 200, { status: 'success', message: 'Inquiry deleted.' });
        }
      }

      // ADMIN STORE SETTINGS: GET & PUT /api/admin/settings
      if (route1 === 'settings') {
        if (req.method === 'GET') {
          const rows = await safeQuery('SELECT key, value FROM site_settings');
          const settingsMap = {};
          for (const row of rows) {
            try {
              settingsMap[row.key] = JSON.parse(row.value);
            } catch {
              settingsMap[row.key] = row.value;
            }
          }
          return sendJson(res, 200, { status: 'success', data: settingsMap });
        }
        if (req.method === 'PUT' || req.method === 'POST') {
          if (!sql) return sendJson(res, 503, { status: 'fail', message: 'DATABASE_URL is not configured.' });
          const body = await getBody(req);
          if (typeof body === 'object' && body !== null) {
            for (const [key, val] of Object.entries(body)) {
              if (val === undefined) continue;
              const valStr =
                val === null
                  ? 'null'
                  : typeof val === 'object'
                  ? JSON.stringify(val)
                  : String(val);
              await sql.query(
                `INSERT INTO site_settings (key, value, category, label, updated_at)
                 VALUES ($1, $2, 'store', $1, NOW())
                 ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
                [key, valStr]
              );
            }
          }
          return sendJson(res, 200, {
            status: 'success',
            message: 'Store settings saved successfully in database!',
            data: body,
          });
        }
      }
    }

    // ------------------------------------------------------------------------
    // SETTINGS (Public Store Settings: GET /api/settings)
    // ------------------------------------------------------------------------
    if (route0 === 'settings') {
      if (req.method === 'GET') {
        const rows = await safeQuery('SELECT key, value FROM site_settings');
        const settingsMap = {};
        for (const row of rows) {
          try {
            settingsMap[row.key] = JSON.parse(row.value);
          } catch {
            settingsMap[row.key] = row.value;
          }
        }
        return sendJson(res, 200, { status: 'success', data: settingsMap });
      }
    }

    // ------------------------------------------------------------------------
    // CATEGORIES
    // ------------------------------------------------------------------------
    if (route0 === 'categories') {
      const rows = await safeQuery(
        `SELECT c.id, c.name, c.slug, c.description, c.image_url, c.sort_order, COUNT(p.id)::int AS product_count
         FROM categories c
         LEFT JOIN products p ON p.category_id = c.id AND p.status = 'active'
         WHERE c.is_active = true
         GROUP BY c.id
         ORDER BY c.sort_order ASC, c.id ASC`
      );
      const subs = await safeQuery('SELECT id, category_id, name, slug, sort_order FROM subcategories WHERE is_active = true ORDER BY sort_order ASC, id ASC');
      const data = rows.map((c) => ({
        ...c,
        subcategories: subs.filter((s) => s.category_id === c.id),
      }));
      return sendJson(res, 200, { status: 'success', data });
    }

    // ------------------------------------------------------------------------
    // AUTH (Login, Logout, Me)
    // ------------------------------------------------------------------------
    if (route0 === 'auth') {
      if (route1 === 'logout') {
        return sendJson(res, 200, { status: 'success', message: 'Logged out successfully' });
      }

      if (route1 === 'me') {
        const userId = getRequestUserId(req);
        if (userId) {
          const userRows = await safeQuery(
            'SELECT id, name, name AS full_name, email, phone, role, is_active FROM users WHERE id = $1 LIMIT 1',
            [userId]
          );
          if (userRows.length > 0 && userRows[0].is_active) {
            return sendJson(res, 200, {
              status: 'success',
              user: userRows[0],
              data: { user: userRows[0] },
            });
          }
        }

        return sendJson(res, 401, { status: 'fail', message: 'Not authenticated' });
      }

      if (route1 === 'register' && req.method === 'POST') {
        const body = await getBody(req);
        const name = (body.full_name || body.name || '').trim();
        const email = (body.email || '').trim().toLowerCase();
        const phone = (body.phone || '').trim() || null;
        const password = body.password || '';

        if (!name || !email || password.length < 6) {
          return sendJson(res, 400, {
            status: 'fail',
            message: 'Name, valid email, and password (min 6 characters) are required.',
          });
        }

        const existing = await safeQuery('SELECT id FROM users WHERE LOWER(email) = LOWER($1) LIMIT 1', [email]);
        if (existing.length > 0) {
          return sendJson(res, 409, {
            status: 'fail',
            message: 'An account with this email already exists.',
          });
        }

        const passwordHash = await hashPassword(password);
        const inserted = await sql.query(
          `INSERT INTO users (name, email, phone, password_hash, role, is_active, auth_provider, created_at, updated_at)
           VALUES ($1, $2, $3, $4, 'customer', true, 'local', NOW(), NOW())
           RETURNING id, name, name AS full_name, email, phone, role, is_active`,
          [name, email, phone, passwordHash]
        );
        const user = inserted[0];
        const token = `vec_token_${user.id}_${Date.now()}`;
        return sendJson(res, 201, {
          status: 'success',
          token,
          user,
          data: { token, user },
        });
      }

      if (route1 === 'login' && req.method === 'POST') {
        const body = await getBody(req);
        const email = (body.email || '').trim().toLowerCase();
        const password = body.password || '';

        if (!email || !password) {
          return sendJson(res, 400, {
            status: 'fail',
            message: 'Please provide both email and password.',
          });
        }

        if (!sql) {
          return sendJson(res, 503, {
            status: 'fail',
            message:
              'Database connection is not yet configured. Please set the DATABASE_URL environment variable in your Vercel Project Settings.',
          });
        }

        const userRows = await safeQuery(
          'SELECT id, name, email, phone, role, password_hash, is_active FROM users WHERE LOWER(email) = LOWER($1) LIMIT 1',
          [email]
        );

        if (userRows.length === 0) {
          return sendJson(res, 401, {
            status: 'fail',
            message: 'Invalid email or password.',
          });
        }

        const user = userRows[0];

        if (!user.is_active) {
          return sendJson(res, 403, {
            status: 'fail',
            message: 'Your account is deactivated. Please contact support.',
          });
        }

        const isPasswordValid = await verifyPassword(password, user.password_hash);

        if (!isPasswordValid) {
          return sendJson(res, 401, {
            status: 'fail',
            message: 'Invalid email or password.',
          });
        }

        delete user.password_hash;
        const token = `vec_token_${user.id}_${Date.now()}`;

        return sendJson(res, 200, {
          status: 'success',
          message: 'Logged in successfully!',
          token,
          user,
          data: {
            token,
            user,
          },
        });
      }
    }

    // ------------------------------------------------------------------------
    // CONTACT INQUIRIES
    // ------------------------------------------------------------------------
    if (route0 === 'contact' && req.method === 'POST') {
      const body = await getBody(req);
      const name = (body.name || '').trim();
      const email = (body.email || '').trim();
      const subject = (body.subject || '').trim();
      const message = (body.message || '').trim();
      if (!name || !email || !subject || !message) {
        return sendJson(res, 400, { status: 'fail', message: 'Please fill in all required fields.' });
      }
      const rows = await sql.query(
        `INSERT INTO contact_messages (name, email, phone, subject, message, is_read, created_at)
         VALUES ($1, $2, $3, $4, $5, false, NOW())
         RETURNING *`,
        [name, email, (body.phone || '').trim() || null, subject, message]
      );
      return sendJson(res, 201, { status: 'success', data: rows[0] });
    }

    // ------------------------------------------------------------------------
    // USER PROFILE, PASSWORD & ADDRESSES
    // ------------------------------------------------------------------------
    if (route0 === 'users') {
      const userId = getRequestUserId(req);
      if (!userId) {
        return sendJson(res, 401, { status: 'fail', message: 'Not authenticated.' });
      }

      if (route1 === 'profile') {
        if (req.method === 'GET') {
          const rows = await safeQuery(
            'SELECT id, name, name AS full_name, email, phone, role, is_active FROM users WHERE id = $1 LIMIT 1',
            [userId]
          );
          return sendJson(res, 200, { status: 'success', data: rows[0] || null });
        }
        if (req.method === 'PUT') {
          const body = await getBody(req);
          const rows = await sql.query(
            `UPDATE users SET
              name = COALESCE($1, name),
              phone = COALESCE($2, phone),
              updated_at = NOW()
             WHERE id = $3
             RETURNING id, name, name AS full_name, email, phone, role, is_active`,
            [body.full_name || body.name || null, body.phone ?? null, userId]
          );
          return sendJson(res, 200, { status: 'success', data: rows[0] || null });
        }
      }

      if (route1 === 'password' && req.method === 'PUT') {
        const body = await getBody(req);
        if (!body.current_password || !body.new_password || body.new_password.length < 6) {
          return sendJson(res, 400, { status: 'fail', message: 'Valid current and new passwords are required.' });
        }
        const rows = await safeQuery('SELECT password_hash FROM users WHERE id = $1 LIMIT 1', [userId]);
        if (rows.length === 0 || !(await verifyPassword(body.current_password, rows[0].password_hash))) {
          return sendJson(res, 400, { status: 'fail', message: 'Current password is incorrect.' });
        }
        const nextHash = await hashPassword(body.new_password);
        await sql.query('UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2', [nextHash, userId]);
        return sendJson(res, 200, { status: 'success', message: 'Password updated successfully!' });
      }

      if (route1 === 'addresses') {
        if (!route2 && req.method === 'GET') {
          const rows = await safeQuery(
            'SELECT * FROM addresses WHERE user_id = $1 ORDER BY is_default DESC, id DESC',
            [userId]
          );
          return sendJson(res, 200, { status: 'success', data: rows });
        }
        if (!route2 && req.method === 'POST') {
          const body = await getBody(req);
          if (body.is_default) {
            await sql.query('UPDATE addresses SET is_default = false WHERE user_id = $1', [userId]);
          }
          const rows = await sql.query(
            `INSERT INTO addresses (user_id, label, full_name, phone, address, city, area, postal_code, country, is_default, created_at, updated_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW(), NOW())
             RETURNING *`,
            [
              userId,
              body.label || 'Home',
              body.full_name || '',
              body.phone || '',
              body.address || '',
              body.city || 'Dhaka',
              body.area || '',
              body.postal_code || '',
              body.country || 'Bangladesh',
              Boolean(body.is_default),
            ]
          );
          return sendJson(res, 201, { status: 'success', data: rows[0] });
        }
        if (route2 && req.method === 'PUT') {
          const addrId = parseInt(route2, 10);
          const body = await getBody(req);
          if (body.is_default) {
            await sql.query('UPDATE addresses SET is_default = false WHERE user_id = $1', [userId]);
          }
          const rows = await sql.query(
            `UPDATE addresses SET
              label = COALESCE($1, label),
              full_name = COALESCE($2, full_name),
              phone = COALESCE($3, phone),
              address = COALESCE($4, address),
              city = COALESCE($5, city),
              area = COALESCE($6, area),
              postal_code = COALESCE($7, postal_code),
              is_default = COALESCE($8, is_default),
              updated_at = NOW()
             WHERE id = $9 AND user_id = $10
             RETURNING *`,
            [
              body.label ?? null,
              body.full_name ?? null,
              body.phone ?? null,
              body.address ?? null,
              body.city ?? null,
              body.area ?? null,
              body.postal_code ?? null,
              body.is_default !== undefined ? Boolean(body.is_default) : null,
              addrId,
              userId,
            ]
          );
          return sendJson(res, 200, { status: 'success', data: rows[0] || null });
        }
        if (route2 && req.method === 'DELETE') {
          await sql.query('DELETE FROM addresses WHERE id = $1 AND user_id = $2', [parseInt(route2, 10), userId]);
          return sendJson(res, 200, { status: 'success', message: 'Address deleted.' });
        }
      }
    }

    // ------------------------------------------------------------------------
    // PRODUCT REVIEWS
    // ------------------------------------------------------------------------
    if (route0 === 'reviews' && route1 === 'product' && route2) {
      const productId = parseInt(route2, 10);
      if (req.method === 'GET') {
        const rows = await safeQuery(
          `SELECT r.*, u.name AS user_name
           FROM reviews r
           LEFT JOIN users u ON r.user_id = u.id
           WHERE r.product_id = $1 AND r.is_visible = true
           ORDER BY r.created_at DESC, r.id DESC`,
          [productId]
        );
        return sendJson(res, 200, { status: 'success', data: rows });
      }
      if (req.method === 'POST') {
        const userId = getRequestUserId(req);
        if (!userId) {
          return sendJson(res, 401, { status: 'fail', message: 'Please log in to submit a review.' });
        }
        const body = await getBody(req);
        const rows = await sql.query(
          `INSERT INTO reviews (user_id, product_id, order_id, rating, comment, is_visible, created_at, updated_at)
           VALUES ($1, $2, $3, $4, $5, true, NOW(), NOW())
           RETURNING *`,
          [
            userId,
            productId,
            body.order_id ? parseInt(body.order_id, 10) : null,
            Math.max(1, Math.min(5, parseInt(body.rating, 10) || 5)),
            (body.comment || '').trim(),
          ]
        );
        return sendJson(res, 201, { status: 'success', data: rows[0] });
      }
    }

    // ------------------------------------------------------------------------
    // CART & WISHLIST
    // ------------------------------------------------------------------------
    if (route0 === 'cart' || route0 === 'wishlist') {
      if (req.method === 'GET') {
        return sendJson(res, 200, { status: 'success', data: { items: [] } });
      }
      return sendJson(res, 200, { status: 'success', message: 'Action recorded' });
    }

    // ------------------------------------------------------------------------
    // ORDERS
    // ------------------------------------------------------------------------
    if (route0 === 'orders') {
      if (req.method === 'POST') {
        const userId = getRequestUserId(req);
        const body = await getBody(req);
        const cfgRows = await safeQuery(
          `SELECT key, value FROM site_settings
           WHERE key IN (
             'checkoutEnabled', 'checkoutDisabledMessage', 'enabledPaymentMethods',
             'insideDhakaFee', 'outsideDhakaFee', 'freeShippingThreshold',
             'shipping_fee_dhaka', 'shipping_fee_outside', 'free_shipping_threshold'
           )`
        );
        const cfg = {};
        for (const row of cfgRows) {
          try {
            cfg[row.key] = JSON.parse(row.value);
          } catch {
            cfg[row.key] = row.value;
          }
        }
        if (cfg.checkoutEnabled === false || String(cfg.checkoutEnabled).toLowerCase() === 'false') {
          return sendJson(res, 403, {
            status: 'fail',
            message:
              cfg.checkoutDisabledMessage ||
              'Direct online payment checkout is currently paused. Please order via Facebook Messenger.',
          });
        }
        const paymentMethod = body.payment_method || 'cod';
        if (
          cfg.enabledPaymentMethods &&
          typeof cfg.enabledPaymentMethods === 'object' &&
          cfg.enabledPaymentMethods[paymentMethod] === false
        ) {
          return sendJson(res, 400, {
            status: 'fail',
            message: 'The selected payment method is currently disabled.',
          });
        }

        const orderNumber = 'VEC-' + Math.floor(100000 + Math.random() * 900000);
        const itemsInput = Array.isArray(body.items) ? body.items : [];
        const computedSubtotal = itemsInput.reduce(
          (sum, it) => sum + (parseFloat(it.price) || 0) * (parseInt(it.quantity, 10) || 1),
          0
        );
        const subtotal = parseFloat(body.subtotal || body.total_amount || computedSubtotal || 0);
        const shippingCity = body.shipping_city || body.city || 'Dhaka';
        const isDhaka = shippingCity.toLowerCase().includes('dhaka');
        const freeThresh = Number(cfg.freeShippingThreshold ?? cfg.free_shipping_threshold ?? 5000);
        const inDhakaFee = Number(cfg.insideDhakaFee ?? cfg.shipping_fee_dhaka ?? 60);
        const outDhakaFee = Number(cfg.outsideDhakaFee ?? cfg.shipping_fee_outside ?? 120);
        const defaultFee = subtotal >= freeThresh ? 0 : (isDhaka ? inDhakaFee : outDhakaFee);
        const shippingFee = body.shipping_fee !== undefined ? parseFloat(body.shipping_fee) : defaultFee;
        const discount = parseFloat(body.discount || 0);
        const total = parseFloat(body.total || body.total_amount || Math.max(0, subtotal + shippingFee - discount));
        const shippingName = body.shipping_name || body.customer_name || 'Guest Customer';
        const shippingPhone = body.shipping_phone || body.phone || 'N/A';
        const shippingAddress = body.shipping_address || body.address || 'Standard Delivery';

        const orderRows = await sql.query(
          `INSERT INTO orders (
            user_id, order_number, subtotal, discount, shipping_fee, total,
            payment_method, shipping_name, shipping_phone, shipping_address, shipping_city,
            shipping_area, shipping_postal_code, notes, order_status, payment_status
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, 'pending', 'pending')
          RETURNING *`,
          [
            userId,
            orderNumber,
            subtotal,
            discount,
            shippingFee,
            total,
            paymentMethod,
            shippingName,
            shippingPhone,
            shippingAddress,
            shippingCity,
            body.shipping_area || null,
            body.shipping_postal_code || null,
            body.notes || null,
          ]
        );

        const newOrder = orderRows[0];
        const createdItems = [];

        for (const item of itemsInput) {
          const itemRows = await sql.query(
            `INSERT INTO order_items (
              order_id, product_id, product_name, product_slug, sku, price, quantity, subtotal, image_url
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
            RETURNING *`,
            [
              newOrder.id,
              item.product_id || item.id || null,
              item.name || item.product_name || 'Optical Item',
              item.slug || null,
              item.sku || null,
              parseFloat(item.price || 0),
              parseInt(item.quantity || 1, 10),
              parseFloat(item.price || 0) * parseInt(item.quantity || 1, 10),
              item.image || item.image_url || item.primary_image || null,
            ]
          );
          if (itemRows[0]) createdItems.push(itemRows[0]);
        }

        const fullOrder = {
          ...newOrder,
          delivery_fee: newOrder.shipping_fee,
          discount_amount: newOrder.discount,
          items: createdItems,
        };

        return sendJson(res, 201, {
          status: 'success',
          message: 'Order placed successfully!',
          data: {
            ...fullOrder,
            order: fullOrder,
          },
        });
      }

      if (route1 && route2 === 'cancel' && req.method === 'PUT') {
        const idNum = parseInt(route1, 10);
        const rows = await sql.query(
          `UPDATE orders SET order_status = 'cancelled', updated_at = NOW()
           WHERE (id = $1 OR UPPER(order_number) = UPPER($2)) AND order_status = 'pending'
           RETURNING *`,
          [Number.isFinite(idNum) ? idNum : -1, route1]
        );
        if (rows.length === 0) {
          return sendJson(res, 400, { status: 'fail', message: 'Order cannot be cancelled.' });
        }
        return sendJson(res, 200, { status: 'success', data: rows[0] });
      }

      if (route1 && req.method === 'GET') {
        const idNum = parseInt(route1, 10);
        const orderRows = await safeQuery(
          'SELECT * FROM orders WHERE id = $1 OR UPPER(order_number) = UPPER($2) LIMIT 1',
          [Number.isFinite(idNum) ? idNum : -1, route1]
        );
        if (orderRows.length === 0) {
          return sendJson(res, 404, { status: 'fail', message: 'Order not found' });
        }
        const ord = orderRows[0];
        const items = await safeQuery('SELECT * FROM order_items WHERE order_id = $1 ORDER BY id ASC', [ord.id]);
        return sendJson(res, 200, {
          status: 'success',
          data: {
            ...ord,
            delivery_fee: ord.shipping_fee,
            discount_amount: ord.discount,
            items,
          },
        });
      }

      if (!route1 && req.method === 'GET') {
        const userId = getRequestUserId(req);
        if (!userId) {
          return sendJson(res, 401, { status: 'fail', message: 'Not authenticated' });
        }
        const orders = await safeQuery(
          'SELECT * FROM orders WHERE user_id = $1 ORDER BY id DESC LIMIT 50',
          [userId]
        );
        return sendJson(res, 200, { status: 'success', data: orders });
      }
    }

    // ------------------------------------------------------------------------
    // PRODUCTS
    // ------------------------------------------------------------------------
    if (route0 === 'products') {
      // FEATURED & BESTSELLERS
      if (route1 === 'featured') {
        const featuredRows = await safeQuery(
          `SELECT p.*,
            (SELECT image_url FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.is_primary DESC, pi.sort_order ASC, pi.id ASC LIMIT 1) AS primary_image
           FROM products p
           WHERE p.status = 'active'
           ORDER BY p.featured DESC, p.bestseller DESC, p.id ASC LIMIT 8`
        );
        const featured = featuredRows.map((row) => {
          const clean = sanitizeProduct(row);
          return {
            ...clean,
            image_url: clean.primary_image || null,
          };
        });
        return sendJson(res, 200, {
          status: 'success',
          data: { featured, bestsellers: featured },
        });
      }

      // CREATE PRODUCT: POST /api/products
      if (!route1 && req.method === 'POST') {
        if (!sql) return sendJson(res, 503, { status: 'fail', message: 'DATABASE_URL is not configured.' });
        const body = await getBody(req);
        const insertRes = await sql.query(
          `INSERT INTO products (
            name, slug, product_code, sku, price, compare_price, stock, low_stock_threshold, brand,
            frame_material, frame_shape, frame_color, size, gender, status,
            short_description, description, featured, bestseller, new_arrival, category_id, subcategory_id
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22)
          RETURNING *`,
          [
            body.name || 'Untitled Optical Product',
            body.slug || `product-${Date.now()}`,
            body.product_code || `MRM-${Date.now()}`,
            body.sku || body.product_code || String(Date.now()),
            parseFloat(body.price || 0),
            body.compare_price ? parseFloat(body.compare_price) : null,
            parseInt(body.stock || 1, 10),
            parseInt(body.low_stock_threshold || 5, 10),
            body.brand || 'Vision Eye Care',
            body.frame_material || null,
            body.frame_shape || null,
            body.frame_color || null,
            body.size || 'Standard',
            body.gender || 'unisex',
            body.status || 'active',
            body.short_description || null,
            body.description || null,
            Boolean(body.featured),
            Boolean(body.bestseller),
            body.new_arrival !== undefined ? Boolean(body.new_arrival) : true,
            body.category_id ? parseInt(body.category_id, 10) : null,
            body.subcategory_id ? parseInt(body.subcategory_id, 10) : null,
          ]
        );
        const targetId = insertRes[0].id;

        const allImages = Array.isArray(body.images) && body.images.length > 0
          ? body.images.map((img) => (typeof img === 'string' ? img : (img.url || img.image_url || img.src))).filter(Boolean)
          : Array.isArray(body.image_urls) && body.image_urls.length > 0
          ? body.image_urls
          : (body.primary_image || body.image_url ? [body.primary_image || body.image_url] : []);

        if (allImages.length > 0) {
          for (let i = 0; i < allImages.length; i++) {
            await sql.query(
              `INSERT INTO product_images (product_id, image_url, is_primary, sort_order)
               VALUES ($1, $2, $3, $4)`,
              [targetId, allImages[i], i === 0, i]
            );
          }
        }

        return sendJson(res, 201, {
          status: 'success',
          message: 'Product created successfully in database!',
          data: sanitizeProduct(insertRes[0]),
        });
      }

      // UPDATE PRODUCT IMAGES: POST /api/products/:id/images
      if (route1 && route2 === 'images' && req.method === 'POST') {
        if (!sql) return sendJson(res, 503, { status: 'fail', message: 'DATABASE_URL is not configured.' });
        const productId = parseInt(route1, 10);
        const body = await getBody(req);
        const imageUrl = body.image_url || body.url || body.dataUrl || '';
        if (imageUrl) {
          const isPrimary = Boolean(body.is_primary);
          if (isPrimary) {
            await sql.query('UPDATE product_images SET is_primary = false WHERE product_id = $1', [productId]);
          }
          const imgRow = await sql.query(
            `INSERT INTO product_images (product_id, image_url, is_primary, sort_order)
             VALUES ($1, $2, $3, 0) RETURNING *`,
            [productId, imageUrl, isPrimary]
          );
          return sendJson(res, 200, { status: 'success', data: imgRow[0] });
        }
      }

      // DELETE PRODUCT IMAGE: DELETE /api/products/:id/images/:imageId
      if (route1 && route2 === 'images' && segments[3] && req.method === 'DELETE') {
        if (!sql) return sendJson(res, 503, { status: 'fail', message: 'DATABASE_URL is not configured.' });
        const imageId = parseInt(segments[3], 10);
        await sql.query('DELETE FROM product_images WHERE id = $1', [imageId]);
        return sendJson(res, 200, { status: 'success', message: 'Image removed' });
      }

      // UPDATE PRODUCT: PUT /api/products/:id
      if (route1 && req.method === 'PUT') {
        if (!sql) return sendJson(res, 503, { status: 'fail', message: 'DATABASE_URL is not configured.' });
        const body = await getBody(req);
        const queryId = decodeURIComponent(route1).trim();
        const isNumeric = /^\d+$/.test(queryId);

        let existing = [];
        if (isNumeric) {
          existing = await sql.query('SELECT * FROM products WHERE id = $1 LIMIT 1', [parseInt(queryId, 10)]);
        }
        if (existing.length === 0) {
          const codeMatch = queryId.match(/^(mrm-\d+)/i);
          const extractedCode = codeMatch ? codeMatch[1].toUpperCase() : '';
          const cleanSlug = queryId.replace(/^mrm-\d+-?/i, '');

          existing = await sql.query(
            `SELECT * FROM products 
             WHERE product_code ILIKE $1 
                OR slug ILIKE $1 
                OR sku ILIKE $1
                OR (CASE WHEN $2 <> '' THEN (product_code ILIKE $2 OR sku ILIKE $2) ELSE false END)
                OR (CASE WHEN $3 <> '' THEN (slug ILIKE '%' || $3 || '%') ELSE false END)
             LIMIT 1`,
            [queryId, extractedCode, cleanSlug]
          );
        }

        let targetId = existing.length > 0 ? existing[0].id : (isNumeric ? parseInt(queryId, 10) : null);

        if (!targetId) {
          const insertRes = await sql.query(
            `INSERT INTO products (name, slug, product_code, sku, price, stock, brand)
             VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
            [
              body.name || `Product ${queryId}`,
              body.slug || `product-${queryId}`,
              body.product_code || (isNumeric ? `MRM-${String(queryId).padStart(3, '0')}` : queryId),
              body.sku || body.product_code || String(queryId),
              parseFloat(body.price || 0),
              parseInt(body.stock || 1, 10),
              body.brand || 'Vision Eye Care',
            ]
          );
          targetId = insertRes[0].id;
        }

        await sql.query(
          `UPDATE products SET
            name = COALESCE($1, name),
            price = COALESCE($2, price),
            compare_price = $3,
            stock = COALESCE($4, stock),
            low_stock_threshold = COALESCE($5, low_stock_threshold),
            brand = COALESCE($6, brand),
            frame_material = COALESCE($7, frame_material),
            frame_shape = COALESCE($8, frame_shape),
            frame_color = COALESCE($9, frame_color),
            size = COALESCE($10, size),
            gender = COALESCE($11, gender),
            short_description = COALESCE($12, short_description),
            description = COALESCE($13, description),
            product_code = COALESCE($14, product_code),
            sku = COALESCE($15, sku),
            featured = COALESCE($16, featured),
            bestseller = COALESCE($17, bestseller),
            new_arrival = COALESCE($18, new_arrival),
            category_id = COALESCE($19, category_id),
            subcategory_id = $20,
            status = COALESCE($21, status),
            updated_at = NOW()
           WHERE id = $22`,
          [
            body.name || null,
            body.price !== undefined ? parseFloat(body.price) : null,
            body.compare_price ? parseFloat(body.compare_price) : null,
            body.stock !== undefined ? parseInt(body.stock, 10) : null,
            body.low_stock_threshold !== undefined ? parseInt(body.low_stock_threshold, 10) : null,
            body.brand || null,
            body.frame_material || null,
            body.frame_shape || null,
            body.frame_color || null,
            body.size || null,
            body.gender || null,
            body.short_description || null,
            body.description || null,
            body.product_code || null,
            body.sku || null,
            body.featured !== undefined ? Boolean(body.featured) : null,
            body.bestseller !== undefined ? Boolean(body.bestseller) : null,
            body.new_arrival !== undefined ? Boolean(body.new_arrival) : null,
            body.category_id ? parseInt(body.category_id, 10) : null,
            body.subcategory_id ? parseInt(body.subcategory_id, 10) : null,
            body.status || null,
            targetId,
          ]
        );

        const allImages = Array.isArray(body.images) && body.images.length > 0
          ? body.images.map((img) => (typeof img === 'string' ? img : (img.url || img.image_url || img.src))).filter(Boolean)
          : Array.isArray(body.image_urls) && body.image_urls.length > 0
          ? body.image_urls
          : (body.primary_image || body.image_url ? [body.primary_image || body.image_url] : []);

        if (allImages.length > 0) {
          await sql.query('DELETE FROM product_images WHERE product_id = $1', [targetId]);
          for (let i = 0; i < allImages.length; i++) {
            await sql.query(
              `INSERT INTO product_images (product_id, image_url, is_primary, sort_order)
               VALUES ($1, $2, $3, $4)`,
              [targetId, allImages[i], i === 0, i]
            );
          }
        }

        const updatedRow = await sql.query('SELECT * FROM products WHERE id = $1', [targetId]);
        const imgRows = await sql.query(
          'SELECT id, image_url, is_primary, sort_order FROM product_images WHERE product_id = $1 ORDER BY is_primary DESC, sort_order ASC, id ASC',
          [targetId]
        );

        const primaryImg = imgRows.find((i) => i.is_primary)?.image_url || imgRows[0]?.image_url || null;

        return sendJson(res, 200, {
          status: 'success',
          message: 'Product updated successfully in database!',
          data: {
            ...sanitizeProduct(updatedRow[0]),
            primary_image: primaryImg,
            image_url: primaryImg,
            images: imgRows.map((img, idx) => ({
              id: img.id,
              url: img.image_url,
              image_url: img.image_url,
              is_primary: img.is_primary || idx === 0,
            })),
          },
        });
      }

      // DELETE PRODUCT: DELETE /api/products/:id
      if (route1 && req.method === 'DELETE') {
        if (!sql) return sendJson(res, 503, { status: 'fail', message: 'DATABASE_URL is not configured.' });
        const id = parseInt(route1, 10);
        await sql.query('DELETE FROM product_images WHERE product_id = $1', [id]);
        await sql.query('DELETE FROM products WHERE id = $1', [id]);
        return sendJson(res, 200, { status: 'success', message: 'Product deleted' });
      }

      // GET SINGLE PRODUCT: GET /api/products/:idOrSlug
      if (route1 && req.method === 'GET') {
        const queryId = decodeURIComponent(route1).trim();
        const isNumeric = /^\d+$/.test(queryId);

        let rows = [];
        if (isNumeric) {
          rows = await safeQuery(
            `SELECT p.*, c.name AS category_name, c.slug AS category_slug
             FROM products p
             LEFT JOIN categories c ON p.category_id = c.id
             WHERE p.id = $1 LIMIT 1`,
            [parseInt(queryId, 10)]
          );
        }

        if (rows.length === 0) {
          const codeMatch = queryId.match(/^(mrm-\d+)/i);
          const extractedCode = codeMatch ? codeMatch[1].toUpperCase() : '';
          const cleanSlug = queryId.replace(/^mrm-\d+-?/i, '');

          rows = await safeQuery(
            `SELECT p.*, c.name AS category_name, c.slug AS category_slug
             FROM products p
             LEFT JOIN categories c ON p.category_id = c.id
             WHERE p.product_code ILIKE $1 
                OR p.slug ILIKE $1 
                OR p.sku ILIKE $1
                OR (CASE WHEN $2 <> '' THEN (p.product_code ILIKE $2 OR p.sku ILIKE $2) ELSE false END)
                OR (CASE WHEN $3 <> '' THEN (p.slug ILIKE '%' || $3 || '%') ELSE false END)
             LIMIT 1`,
            [queryId, extractedCode, cleanSlug]
          );
        }

        if (rows.length > 0) {
          const product = rows[0];
          const imgRows = await safeQuery(
            'SELECT id, image_url, is_primary, sort_order FROM product_images WHERE product_id = $1 ORDER BY is_primary DESC, sort_order ASC, id ASC',
            [product.id]
          );

          const primaryImg = imgRows.find((i) => i.is_primary)?.image_url || imgRows[0]?.image_url || null;

          return sendJson(res, 200, {
            status: 'success',
            data: {
              ...sanitizeProduct(product),
              primary_image: primaryImg,
              image_url: primaryImg,
              images: imgRows.map((img, idx) => ({
                id: img.id,
                url: img.image_url,
                image_url: img.image_url,
                is_primary: img.is_primary || idx === 0,
              })),
            },
          });
        }

        return sendJson(res, 404, { status: 'fail', message: 'Product not found' });
      }

      // GET PRODUCTS LIST: GET /api/products
      if (req.method === 'GET') {
        const search = url.searchParams.get('search') || '';
        const brand = url.searchParams.get('brand') || '';
        const category = url.searchParams.get('category') || '';
        const gender = url.searchParams.get('gender') || '';
        const frameShape = url.searchParams.get('frame_shape') || '';
        const minPrice = url.searchParams.get('min_price') || '';
        const maxPrice = url.searchParams.get('max_price') || '';
        const inStock = url.searchParams.get('in_stock');
        const sort = url.searchParams.get('sort') || 'newest';
        const featured = url.searchParams.get('featured');
        const bestseller = url.searchParams.get('bestseller');
        const newArrival = url.searchParams.get('new_arrival');
        const page = Math.max(1, parseInt(url.searchParams.get('page'), 10) || 1);
        const limit = Math.max(1, parseInt(url.searchParams.get('limit'), 10) || 15);

        let query = `
          SELECT p.*, c.name AS category_name, c.slug AS category_slug,
            (SELECT image_url FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.is_primary DESC, pi.sort_order ASC, pi.id ASC LIMIT 1) AS primary_image
          FROM products p
          LEFT JOIN categories c ON p.category_id = c.id
          WHERE 1=1
        `;
        const params = [];
        let idx = 1;

        if (search) {
          query += ` AND (p.name ILIKE $${idx} OR p.product_code ILIKE $${idx} OR p.sku ILIKE $${idx} OR p.brand ILIKE $${idx} OR p.frame_shape ILIKE $${idx} OR p.frame_color ILIKE $${idx})`;
          params.push(`%${search}%`);
          idx++;
        }

        if (brand) {
          query += ` AND LOWER(p.brand) = LOWER($${idx})`;
          params.push(brand);
          idx++;
        }

        if (category) {
          const catLower = category.toLowerCase().trim();
          if (catLower === 'eyeglasses') {
            query += ` AND (c.slug IN ('eyeglasses', 'prescription-glasses', 'blue-light-glasses') OR p.category_id::text = $${idx})`;
            params.push(catLower);
            idx++;
          } else {
            query += ` AND (p.category_id::text = $${idx} OR LOWER(c.slug) = LOWER($${idx}))`;
            params.push(category);
            idx++;
          }
        }

        if (gender) {
          query += ` AND LOWER(p.gender) = LOWER($${idx})`;
          params.push(gender);
          idx++;
        }

        if (frameShape) {
          query += ` AND LOWER(p.frame_shape) = LOWER($${idx})`;
          params.push(frameShape);
          idx++;
        }

        if (minPrice !== '' && !Number.isNaN(parseFloat(minPrice))) {
          query += ` AND p.price >= $${idx}`;
          params.push(parseFloat(minPrice));
          idx++;
        }

        if (maxPrice !== '' && !Number.isNaN(parseFloat(maxPrice))) {
          query += ` AND p.price <= $${idx}`;
          params.push(parseFloat(maxPrice));
          idx++;
        }

        if (inStock === 'true' || inStock === true) {
          query += ' AND p.stock > 0';
        }

        if (featured === 'true' || featured === true) {
          query += ' AND p.featured = true';
        }
        if (bestseller === 'true' || bestseller === true) {
          query += ' AND p.bestseller = true';
        }
        if (newArrival === 'true' || newArrival === true) {
          query += ' AND p.new_arrival = true';
        }

        const countRes = await safeQuery(`SELECT COUNT(*) AS total FROM (${query}) AS sub`, params);
        const total = parseInt(countRes[0]?.total || 0, 10);

        const orderMap = {
          price_asc: 'p.price ASC, p.id ASC',
          price_desc: 'p.price DESC, p.id ASC',
          brand_asc: 'p.brand ASC NULLS LAST, p.id ASC',
          brand_desc: 'p.brand DESC NULLS LAST, p.id ASC',
          name_asc: 'p.name ASC, p.id ASC',
          popular: 'p.bestseller DESC, p.featured DESC, p.id ASC',
        };
        const orderClause = orderMap[sort] || 'p.id ASC';

        query += ` ORDER BY ${orderClause} LIMIT $${idx} OFFSET $${idx + 1}`;
        params.push(limit, (page - 1) * limit);

        const products = await safeQuery(query, params);

        const allImgs = products.length > 0
          ? await safeQuery(
              'SELECT id, product_id, image_url, is_primary, sort_order FROM product_images WHERE product_id = ANY($1::int[]) ORDER BY sort_order ASC, id ASC',
              [products.map((p) => p.id)]
            )
          : [];

        const cleanProducts = products.map((raw) => {
          const clean = sanitizeProduct(raw);
          const pImgs = allImgs.filter((i) => i.product_id === clean.id);
          clean.images = pImgs.map((img, iIdx) => ({
            id: img.id,
            url: img.image_url,
            image_url: img.image_url,
            is_primary: img.is_primary || iIdx === 0,
          }));
          if (!clean.primary_image && clean.images.length > 0) {
            clean.primary_image = clean.images[0].url;
          }
          clean.image_url = clean.primary_image || null;
          return clean;
        });

        const brandRows = await safeQuery(
          "SELECT DISTINCT brand FROM products WHERE status = 'active' AND brand IS NOT NULL AND brand <> '' ORDER BY brand ASC"
        );
        const brands = brandRows.map((b) => b.brand);
        const totalPages = Math.ceil(total / limit) || 1;

        return sendJson(res, 200, {
          status: 'success',
          data: {
            products: cleanProducts,
            brands,
            pagination: {
              page,
              totalPages,
              total,
              current_page: page,
              total_pages: totalPages,
              total_products: total,
              limit,
            },
          },
        });
      }
    }

    // Default route fallback
    return sendJson(res, 404, { status: 'fail', message: `Route not found: ${pathname}` });
  } catch (error) {
    console.error('API Error:', error);
    const statusCode = error?.statusCode || 500;
    return sendJson(res, statusCode, { status: 'error', message: error.message || 'Server error' });
  }
}
