import express from 'express';
import { queryAll, queryOne, runSql, withTransaction } from '../db.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { calculateCouponDiscount } from './coupons.js';
import { sendPurchaseConfirmationEmail } from '../services/emailService.js';
import { getGatewayAdapter } from '../services/paymentGateways.js';

export const paymentAdminRouter = express.Router();
export const paymentRouter = express.Router();

async function getPaymentSettingsMap() {
  const rows = await queryAll("SELECT `key`, `value` FROM site_settings WHERE `key` LIKE 'payment_%'");
  const map = {};
  for (const r of rows) map[r.key] = r.value;
  return {
    provider: map.payment_provider || 'razorpay',
    custom_label: map.payment_custom_label || '',
    endpoint_url: map.payment_endpoint_url || '',
    enabled: map.payment_enabled !== 'false',
    sandbox_mode: map.payment_sandbox_mode !== 'false',
    key_id: map.payment_key_id || '',
    secret_key: map.payment_secret_key || '',
    webhook_secret: map.payment_webhook_secret || ''
  };
}

async function saveSetting(key, value) {
  await runSql(
    'INSERT INTO site_settings (`key`, `value`) VALUES (?, ?) ON DUPLICATE KEY UPDATE `value` = VALUES(`value`)',
    [key, String(value)]
  );
}

paymentAdminRouter.get('/', requireAuth, requireAdmin, async (req, res) => {
  const pg = await getPaymentSettingsMap();
  const adapter = getGatewayAdapter(pg.provider);
  res.json({
    paymentSettings: {
      ...pg,
      configured: adapter.isConfigured(pg)
    }
  });
});

paymentAdminRouter.put('/', requireAuth, requireAdmin, async (req, res) => {
  try {
    const {
      provider = 'razorpay',
      custom_label = '',
      endpoint_url = '',
      enabled = true,
      sandbox_mode = true,
      key_id = '',
      secret_key = '',
      webhook_secret = ''
    } = req.body || {};

    await saveSetting('payment_provider', String(provider).trim().toLowerCase() || 'razorpay');
    await saveSetting('payment_custom_label', String(custom_label).trim());
    await saveSetting('payment_endpoint_url', String(endpoint_url).trim());
    await saveSetting('payment_enabled', String(Boolean(enabled)));
    await saveSetting('payment_sandbox_mode', String(Boolean(sandbox_mode)));
    await saveSetting('payment_key_id', String(key_id).trim());
    await saveSetting('payment_secret_key', String(secret_key).trim());
    await saveSetting('payment_webhook_secret', String(webhook_secret).trim());

    const pg = await getPaymentSettingsMap();
    const adapter = getGatewayAdapter(pg.provider);
    res.json({
      paymentSettings: {
        ...pg,
        configured: adapter.isConfigured(pg)
      }
    });
  } catch (err) {
    console.error('Update payment settings error:', err);
    res.status(500).json({ error: 'Failed to save payment gateway settings.' });
  }
});

async function resolveCartAndDiscount(items, couponCode) {
  const resolvedItems = [];
  let subtotal = 0;

  for (const item of items) {
    const course = await queryOne(
      'SELECT id, title, price_inr, is_free, is_coming_soon, course_link, course_link_label FROM courses WHERE id = ?',
      [Number(item.courseId)]
    );
    if (!course) {
      const err = new Error(`Course ID ${item.courseId} not found.`);
      err.statusCode = 404;
      throw err;
    }
    if (Boolean(Number(course.is_coming_soon))) {
      const err = new Error(`"${course.title}" is coming soon and enrollment is not open yet.`);
      err.statusCode = 409;
      throw err;
    }
    const qty = Math.max(1, Number(item.qty || 1));
    const unitPrice = course.is_free ? 0 : Number(course.price_inr || 0);
    subtotal += unitPrice * qty;
    resolvedItems.push({
      courseId: course.id,
      title: course.title,
      price_inr: unitPrice,
      course_link: course.course_link || '',
      course_link_label: course.course_link_label || 'Open Course / Join Class',
      qty
    });
  }

  let discount = 0;
  let appliedCode = '';
  if (subtotal > 0 && couponCode && String(couponCode).trim()) {
    const cleanCode = String(couponCode).trim().toUpperCase();
    const coupon = await queryOne('SELECT * FROM coupons WHERE code = ?', [cleanCode]);
    if (coupon) {
      const resDiscount = calculateCouponDiscount(coupon, subtotal);
      if (resDiscount.valid) {
        discount = resDiscount.discount;
        appliedCode = coupon.code;
      }
    }
  }

  const total = Math.max(0, subtotal - discount);
  return { resolvedItems, subtotal, discount, appliedCode, total };
}

paymentRouter.post('/create-order', requireAuth, async (req, res) => {
  try {
    const { items = [], couponCode = '' } = req.body || {};
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Cart is empty.' });
    }

    const { resolvedItems, subtotal, discount, appliedCode, total } = await resolveCartAndDiscount(items, couponCode);
    const pg = await getPaymentSettingsMap();
    const adapter = getGatewayAdapter(pg.provider);

    if (total === 0) {
      return res.json({
        gatewayMode: 'free',
        amountInr: 0,
        currency: 'INR',
        resolvedItems
      });
    }

    if (!adapter.isConfigured(pg)) {
      return res.status(400).json({
        error: 'Payment gateway is not configured yet. Please add an active gateway in Admin settings.'
      });
    }

    const orderPayload = await adapter.createOrder({
      pg,
      total,
      receipt: `fp_${Date.now()}`
    });

    return res.json({
      ...orderPayload,
      subtotal,
      discount,
      appliedCode
    });
  } catch (err) {
    console.error('Create payment order error:', err);
    res.status(err.statusCode || 400).json({ error: err.message || 'Failed to initialize payment.' });
  }
});

paymentRouter.post('/verify', requireAuth, async (req, res) => {
  try {
    const {
      items = [],
      couponCode = '',
      gatewayMode = 'sandbox',
      gatewayOrderId = '',
      gatewayPaymentId = '',
      gatewaySignature = ''
    } = req.body || {};

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'No items to enroll.' });
    }

    const pg = await getPaymentSettingsMap();
    const adapter = getGatewayAdapter(pg.provider);
    const { resolvedItems, subtotal, discount, appliedCode, total } = await resolveCartAndDiscount(items, couponCode);

    if (total > 0) {
      if (!adapter.isConfigured(pg)) {
        return res.status(400).json({
          error: 'Payment gateway is not configured yet. Paid enrollment cannot be confirmed.'
        });
      }
      try {
        adapter.verifyPayment({ pg, gatewayMode, gatewayOrderId, gatewayPaymentId, gatewaySignature });
      } catch (verifyErr) {
        return res.status(400).json({ error: verifyErr.message });
      }
    }

    const orderNumber = `FP-${new Date().getFullYear()}-${Date.now().toString().slice(-5)}-${Math.floor(100 + Math.random() * 900)}`;
    const paymentMethod =
      total === 0
        ? 'free_enrollment'
        : gatewayMode === 'razorpay_live'
        ? `razorpay:${gatewayPaymentId}`
        : `${pg.provider}_${gatewayMode === 'custom_redirect' ? 'live' : 'sandbox'}`;

    const orderObj = await withTransaction(async (tx) => {
      const { lastInsertRowid: orderId } = await tx.runSql(
        `INSERT INTO orders (user_id, order_number, items_json, subtotal_inr, discount_inr, coupon_code, total_inr, payment_method, payment_status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'paid')`,
        [
          req.user.id,
          orderNumber,
          JSON.stringify(resolvedItems),
          subtotal,
          discount,
          appliedCode,
          total,
          paymentMethod
        ]
      );

      for (const item of resolvedItems) {
        await tx.runSql(
          'INSERT IGNORE INTO enrollments (user_id, course_id, order_id) VALUES (?, ?, ?)',
          [req.user.id, item.courseId, orderId]
        );
      }

      const row = await tx.queryOne('SELECT * FROM orders WHERE id = ?', [orderId]);
      return { ...row, items: resolvedItems };
    });

    let emailNotification = { sent: false, mode: 'skipped' };
    try {
      emailNotification = await sendPurchaseConfirmationEmail({
        user: req.user,
        order: orderObj
      });
    } catch (emailErr) {
      console.error('Payment confirmation email warning:', emailErr);
      emailNotification = { sent: false, mode: 'error', error: emailErr.message };
    }

    res.status(201).json({
      verified: true,
      order: orderObj,
      emailNotification
    });
  } catch (err) {
    console.error('Verify payment error:', err);
    const status = err.statusCode || 500;
    res.status(status).json({ error: err.statusCode ? err.message : 'Failed to verify payment and unlock courses.' });
  }
});
