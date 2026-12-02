import express from 'express';
import { queryAll, queryOne, runSql } from '../db.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

export function calculateCouponDiscount(coupon, subtotal) {
  if (!coupon || !coupon.is_active) return { valid: false, discount: 0, reason: 'Coupon is inactive or invalid.' };
  if (coupon.expires_at && new Date(coupon.expires_at) < new Date()) {
    return { valid: false, discount: 0, reason: 'This coupon has expired.' };
  }
  if (subtotal < (coupon.min_order_inr || 0)) {
    return {
      valid: false,
      discount: 0,
      reason: `Minimum order of ₹${coupon.min_order_inr} required for ${coupon.code}.`
    };
  }
  let discount = Math.round((subtotal * coupon.discount_percent) / 100);
  if (coupon.max_discount_inr > 0 && discount > coupon.max_discount_inr) {
    discount = coupon.max_discount_inr;
  }
  return { valid: true, discount, reason: '' };
}

router.post('/validate', async (req, res) => {
  try {
    const { code, subtotal = 0 } = req.body || {};
    if (!code) {
      return res.status(400).json({ valid: false, error: 'Please enter a coupon code.' });
    }
    const cleanCode = String(code).trim().toUpperCase();
    const coupon = await queryOne('SELECT * FROM coupons WHERE code = ?', [cleanCode]);
    if (!coupon) {
      return res.status(404).json({ valid: false, error: `Coupon "${cleanCode}" not found.` });
    }

    const result = calculateCouponDiscount(coupon, Number(subtotal));
    if (!result.valid) {
      return res.status(400).json({ valid: false, error: result.reason });
    }

    res.json({
      valid: true,
      code: coupon.code,
      discount_percent: coupon.discount_percent,
      discount_inr: result.discount,
      description: coupon.description
    });
  } catch (err) {
    console.error('Validate coupon error:', err);
    res.status(500).json({ valid: false, error: 'Failed to validate coupon.' });
  }
});

router.get('/', requireAuth, requireAdmin, async (req, res) => {
  const coupons = await queryAll('SELECT * FROM coupons ORDER BY id DESC');
  res.json({ coupons });
});

router.post('/', requireAuth, requireAdmin, async (req, res) => {
  try {
    const {
      code,
      discount_percent,
      max_discount_inr = 0,
      min_order_inr = 0,
      description = '',
      is_active = 1,
      expires_at = '2027-12-31'
    } = req.body || {};
    if (!code || !discount_percent) {
      return res.status(400).json({ error: 'Code and discount_percent are required.' });
    }
    const cleanCode = String(code).trim().toUpperCase();
    const { lastInsertRowid } = await runSql(
      `INSERT INTO coupons (code, discount_percent, max_discount_inr, min_order_inr, description, is_active, expires_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        cleanCode,
        Number(discount_percent),
        Number(max_discount_inr),
        Number(min_order_inr),
        description,
        is_active ? 1 : 0,
        expires_at
      ]
    );
    const created = await queryOne('SELECT * FROM coupons WHERE id = ?', [lastInsertRowid]);
    res.status(201).json({ coupon: created });
  } catch (err) {
    console.error('Create coupon error:', err);
    res.status(500).json({ error: 'Failed to create coupon. Code might already exist.' });
  }
});

router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  await runSql('DELETE FROM coupons WHERE id = ?', [Number(req.params.id)]);
  res.json({ deleted: true });
});

export default router;
