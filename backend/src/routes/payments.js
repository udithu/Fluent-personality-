import crypto from 'crypto';
import express from 'express';
import { queryAll, queryOne, runSql, withTransaction } from '../db.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { calculateCouponDiscount } from './coupons.js';
import { sendPurchaseConfirmationEmail } from '../services/emailService.js';

export const paymentAdminRouter = express.Router();
export const paymentRouter = express.Router();

async function getPaymentSettingsMap() {
  const rows = await queryAll("SELECT `key`, `value` FROM site_settings WHERE `key` LIKE 'payment_%'");
  const map = {};
  for (const r of rows) map[r.key] = r.value;
  return {
    provider: map.payment_provider || 'razorpay',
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
  res.json({ paymentSettings: await getPaymentSettingsMap() });
});

paymentAdminRouter.put('/', requireAuth, requireAdmin, async (req, res) => {
  try {
    const {
      provider = 'razorpay',
      enabled = true,
      sandbox_mode = true,
      key_id = '',
      secret_key = '',
      webhook_secret = ''
    } = req.body || {};

    await saveSetting('payment_provider', String(provider));
    await saveSetting('payment_enabled', String(Boolean(enabled)));
    await saveSetting('payment_sandbox_mode', String(Boolean(sandbox_mode)));
    await saveSetting('payment_key_id', String(key_id).trim());
    await saveSetting('payment_secret_key', String(secret_key).trim());
    await saveSetting('payment_webhook_secret', String(webhook_secret).trim());

    res.json({ paymentSettings: await getPaymentSettingsMap() });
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
      'SELECT id, title, price_inr, is_free, course_link, course_link_label FROM courses WHERE id = ?',
      [Number(item.courseId)]
    );
    if (!course) {
      throw new Error(`Course ID ${item.courseId} not found.`);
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

    if (!pg.enabled) {
      return res.status(400).json({ error: 'Online payment gateway is currently disabled by Admin.' });
    }

    if (total === 0) {
      return res.json({
        gatewayMode: 'free',
        amountInr: 0,
        currency: 'INR',
        resolvedItems
      });
    }

    const hasKeys = Boolean(pg.key_id && pg.secret_key);

    if (pg.provider === 'razorpay' && hasKeys) {
      const auth = Buffer.from(`${pg.key_id}:${pg.secret_key}`).toString('base64');
      const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          amount: total * 100,
          currency: 'INR',
          receipt: `fp_${Date.now()}`
        })
      });
      const rzpData = await rzpRes.json().catch(() => ({}));
      if (!rzpRes.ok) {
        return res.status(400).json({
          error: rzpData?.error?.description || 'Razorpay rejected the saved API keys. Please check Admin Payment Settings.'
        });
      }
      return res.json({
        gatewayMode: 'razorpay_live',
        provider: 'razorpay',
        keyId: pg.key_id,
        gatewayOrderId: rzpData.id,
        amountInr: total,
        amountPaise: total * 100,
        currency: 'INR',
        subtotal,
        discount,
        appliedCode
      });
    }

    if (!pg.sandbox_mode && !hasKeys) {
      return res.status(400).json({
        error: 'Payment gateway API keys are missing. Please configure Key ID & Secret Key in Admin Panel or enable Sandbox Mode.'
      });
    }

    // Sandbox / Test Gateway Order
    const sandboxOrderId = `order_sandbox_${Date.now()}`;
    return res.json({
      gatewayMode: 'sandbox',
      provider: pg.provider,
      keyId: pg.key_id || 'rzp_test_sandbox',
      gatewayOrderId: sandboxOrderId,
      amountInr: total,
      amountPaise: total * 100,
      currency: 'INR',
      subtotal,
      discount,
      appliedCode
    });
  } catch (err) {
    console.error('Create payment order error:', err);
    res.status(400).json({ error: err.message || 'Failed to initialize payment.' });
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

    if (gatewayMode === 'razorpay_live') {
      if (!gatewayOrderId || !gatewayPaymentId || !gatewaySignature) {
        return res.status(400).json({ error: 'Missing Razorpay payment verification signature.' });
      }
      const expected = crypto
        .createHmac('sha256', pg.secret_key)
        .update(`${gatewayOrderId}|${gatewayPaymentId}`)
        .digest('hex');
      if (expected !== gatewaySignature) {
        return res.status(400).json({ error: 'Payment signature verification failed.' });
      }
    }

    const { resolvedItems, subtotal, discount, appliedCode, total } = await resolveCartAndDiscount(items, couponCode);
    const orderNumber = `FP-${new Date().getFullYear()}-${Date.now().toString().slice(-5)}-${Math.floor(100 + Math.random() * 900)}`;
    const paymentMethod =
      total === 0
        ? 'free_enrollment'
        : gatewayMode === 'razorpay_live'
        ? `razorpay:${gatewayPaymentId}`
        : `${pg.provider}_sandbox`;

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
    res.status(500).json({ error: 'Failed to verify payment and unlock courses.' });
  }
});
