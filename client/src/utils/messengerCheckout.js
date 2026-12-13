export const CHECKOUT_SETTING_DEFAULTS = {
  checkoutEnabled: true,
  checkoutDisabledMessage:
    'Direct online payment checkout is currently paused. Please complete your order via Facebook Messenger below.',
  enabledPaymentMethods: {
    cod: true,
    bkash: true,
    card: true,
  },
  messengerCheckoutEnabled: true,
  messengerUrl: '',
  messengerButtonText: 'Order via Facebook Messenger',
  messengerButtonColor: '#0084FF',
  messengerHelperText:
    'Redirects directly to our Facebook Page Messenger with your cart product details.',
  messengerGreeting: 'Hello! I would like to order the following items from Vision Eye Care:',
  messengerIncludeProductLinks: true,
  messengerIncludeCustomerDetails: true,
  messengerOpenInNewTab: false,
};

export function toBoolSetting(val, fallback = true) {
  if (val === undefined || val === null || val === '') return fallback;
  if (typeof val === 'boolean') return val;
  if (typeof val === 'string') {
    const low = val.trim().toLowerCase();
    if (low === 'false' || low === '0' || low === 'no') return false;
    if (low === 'true' || low === '1' || low === 'yes') return true;
  }
  return Boolean(val);
}

/**
 * Resolves any Facebook Page URL, m.me link, messenger.com/t/... link,
 * bare username, or numeric Page ID into a clean https://m.me/... target.
 */
export function resolveMessengerTargetUrl(customTarget = '', facebookUrl = '') {
  const raw = String(customTarget || facebookUrl || '').trim();
  if (!raw) return '';

  // Bare Page ID or username (e.g. "61594661346645" or "visioneyecare" or "@visioneyecare")
  if (!raw.includes('/') && !raw.includes('?')) {
    const handle = raw.replace(/^@+/, '').trim();
    return handle ? `https://m.me/${handle}` : '';
  }

  try {
    const normalized = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    const parsed = new URL(normalized);
    const host = parsed.hostname.toLowerCase();

    if (host === 'm.me' || host.endsWith('.m.me')) {
      const slug = parsed.pathname.replace(/^\/+|\/+$/g, '');
      return slug ? `https://m.me/${slug}` : '';
    }

    if (host.includes('messenger.com')) {
      const parts = parsed.pathname.replace(/^\/+|\/+$/g, '').split('/');
      const idx = parts[0] === 't' ? 1 : 0;
      const target = parts[idx];
      return target ? `https://m.me/${target}` : '';
    }

    if (host.includes('facebook.com') || host.includes('fb.com') || host.includes('fb.me')) {
      const path = parsed.pathname.replace(/^\/+|\/+$/g, '');
      if (path.toLowerCase() === 'profile.php') {
        const id = parsed.searchParams.get('id');
        return id ? `https://m.me/${id}` : '';
      }
      if (path.toLowerCase().startsWith('messages/t/')) {
        const target = path.slice('messages/t/'.length).split('/')[0];
        return target ? `https://m.me/${target}` : '';
      }
      const firstSegment = path.split('/')[0];
      if (
        firstSegment &&
        !['watch', 'groups', 'events', 'marketplace', 'gaming', 'share'].includes(
          firstSegment.toLowerCase()
        )
      ) {
        return `https://m.me/${firstSegment}`;
      }
    }

    return parsed.toString();
  } catch {
    return '';
  }
}

export function buildMessengerCartMessage({
  cartItems = [],
  subtotal = 0,
  discountAmount = 0,
  deliveryFee = 0,
  finalTotal = 0,
  appliedCoupon = null,
  customerDetails = {},
  settings = {},
  origin = '',
}) {
  const greeting =
    (settings.messengerGreeting || CHECKOUT_SETTING_DEFAULTS.messengerGreeting).trim();
  const currency = settings.currencySymbol || '৳';
  const includeLinks = toBoolSetting(settings.messengerIncludeProductLinks, true);
  const includeCustomer = toBoolSetting(settings.messengerIncludeCustomerDetails, true);

  const lines = [greeting, '', 'Order Summary:'];

  cartItems.forEach((item, index) => {
    const qty = Math.max(1, parseInt(item.quantity, 10) || 1);
    const unitPrice = parseFloat(item.price) || 0;
    const lineTotal = unitPrice * qty;
    const meta = [
      item.brand ? `Brand: ${item.brand}` : '',
      item.product_code || item.sku ? `Code: ${item.product_code || item.sku}` : '',
      item.frame_color ? `Color: ${item.frame_color}` : '',
    ]
      .filter(Boolean)
      .join(', ');

    lines.push(
      `${index + 1}. ${item.name || 'Eyewear Frame'}${meta ? ` (${meta})` : ''} — Qty: ${qty} x ${currency}${unitPrice.toLocaleString()} = ${currency}${lineTotal.toLocaleString()}`
    );

    if (includeLinks && origin && (item.slug || item.product_id || item.id)) {
      lines.push(`   ${origin}/product/${item.slug || item.product_id || item.id}`);
    }
  });

  lines.push('');
  lines.push(`Subtotal: ${currency}${Number(subtotal || 0).toLocaleString()}`);
  if (discountAmount > 0) {
    lines.push(
      `Discount${appliedCoupon?.code ? ` (${appliedCoupon.code})` : ''}: -${currency}${Number(discountAmount).toLocaleString()}`
    );
  }
  lines.push(
    `Delivery: ${deliveryFee === 0 ? 'FREE' : `${currency}${Number(deliveryFee).toLocaleString()}`}`
  );
  lines.push(`Total Payable: ${currency}${Number(finalTotal || 0).toLocaleString()}`);

  if (includeCustomer && customerDetails) {
    const customerLines = [
      customerDetails.shipping_name ? `Name: ${customerDetails.shipping_name.trim()}` : '',
      customerDetails.shipping_phone ? `Phone: ${customerDetails.shipping_phone.trim()}` : '',
      [
        customerDetails.shipping_address,
        customerDetails.shipping_area,
        customerDetails.shipping_city,
        customerDetails.shipping_postal_code,
      ]
        .map((v) => String(v || '').trim())
        .filter(Boolean)
        .join(', ')
        ? `Address: ${[
            customerDetails.shipping_address,
            customerDetails.shipping_area,
            customerDetails.shipping_city,
            customerDetails.shipping_postal_code,
          ]
            .map((v) => String(v || '').trim())
            .filter(Boolean)
            .join(', ')}`
        : '',
      customerDetails.notes ? `Note: ${customerDetails.notes.trim()}` : '',
    ].filter(Boolean);

    if (customerLines.length > 0) {
      lines.push('', 'Customer Details:', ...customerLines);
    }
  }

  return lines.join('\n');
}

export function buildMessengerRedirectUrl(baseUrl, message = '') {
  if (!baseUrl) return '';
  try {
    const url = new URL(baseUrl);
    if (!message) return url.toString();

    // Keep encoded query param within safe Messenger/browser URL limits
    let textParam = message;
    if (encodeURIComponent(textParam).length > 1800) {
      textParam = `${message.slice(0, 750)}...\n(Full order summary copied — please paste if truncated)`;
    }
    url.searchParams.set('text', textParam);
    return url.toString();
  } catch {
    return baseUrl;
  }
}
