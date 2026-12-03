import express from 'express';
import { queryAll, queryOne, runSql, withTransaction } from '../db.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { calculateCouponDiscount } from './coupons.js';
import { sendPurchaseConfirmationEmail } from '../services/emailService.js';

const router = express.Router();

router.post('/', requireAuth, async (req, res) => {
  try {
    const { items = [], couponCode = '', paymentMethod = 'demo_instant' } = req.body || {};
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'No courses selected for enrollment.' });
    }

    const resolvedItems = [];
    let subtotal = 0;

    for (const item of items) {
      const course = await queryOne(
        'SELECT id, title, price_inr, is_free, is_coming_soon, course_link, course_link_label FROM courses WHERE id = ?',
        [Number(item.courseId)]
      );
      if (!course) {
        return res.status(404).json({ error: `Course ID ${item.courseId} not found.` });
      }
      if (Boolean(Number(course.is_coming_soon))) {
        return res.status(409).json({ error: `"${course.title}" is coming soon and enrollment is not open yet.` });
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
    const finalMethod = total === 0 ? 'free_enrollment' : paymentMethod;

    // Paid courses must be verified through the Admin-configured payment gateway (/api/payments/verify)
    if (total > 0) {
      return res.status(400).json({
        error: 'Paid courses require payment gateway verification before enrollment can be confirmed.'
      });
    }

    if (total === 0) {
      const alreadyEnrolledRows = await queryAll(
        `SELECT course_id FROM enrollments WHERE user_id = ? AND course_id IN (${resolvedItems.map(() => '?').join(',')})`,
        [req.user.id, ...resolvedItems.map((i) => i.courseId)]
      );
      if (alreadyEnrolledRows.length === resolvedItems.length) {
        return res.status(200).json({
          alreadyEnrolled: true,
          message: 'You are already enrolled in this course!',
          order: null,
          emailNotification: { sent: false, mode: 'already_enrolled' }
        });
      }
    }

    const orderNumber = `FP-${new Date().getFullYear()}-${Date.now().toString().slice(-5)}-${Math.floor(100 + Math.random() * 900)}`;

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
          finalMethod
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
      console.error('Order confirmation email warning:', emailErr);
      emailNotification = { sent: false, mode: 'error', error: emailErr.message };
    }

    res.status(201).json({
      order: orderObj,
      emailNotification
    });
  } catch (err) {
    console.error('Create order error:', err);
    res.status(500).json({ error: 'Failed to process order.' });
  }
});

router.get('/my', requireAuth, async (req, res) => {
  try {
    const orders = await queryAll('SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC', [req.user.id]);
    res.json({
      orders: orders.map((o) => ({
        ...o,
        items: JSON.parse(o.items_json || '[]')
      }))
    });
  } catch (err) {
    console.error('Get my orders error:', err);
    res.status(500).json({ error: 'Failed to load orders.' });
  }
});

router.get('/', requireAuth, requireAdmin, async (req, res) => {
  try {
    const orders = await queryAll(
      `SELECT o.*, u.name as student_name, u.email as student_email, u.phone as student_phone,
              COALESCE(MAX(e.certificate_allowed), 0) as certificate_allowed
       FROM orders o
       JOIN users u ON o.user_id = u.id
       LEFT JOIN enrollments e ON e.order_id = o.id
       GROUP BY o.id
       ORDER BY o.id DESC`
    );
    res.json({
      orders: orders.map((o) => ({
        ...o,
        certificate_allowed: Boolean(o.certificate_allowed),
        items: JSON.parse(o.items_json || '[]')
      }))
    });
  } catch (err) {
    console.error('Admin orders error:', err);
    res.status(500).json({ error: 'Failed to load all orders.' });
  }
});

router.put('/:id/certificate', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { allowed } = req.body || {};
    const existing = await queryOne('SELECT id FROM orders WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'Order not found.' });
    }
    await runSql('UPDATE enrollments SET certificate_allowed = ? WHERE order_id = ?', [allowed ? 1 : 0, id]);
    res.json({ ok: true, orderId: id, certificate_allowed: Boolean(allowed) });
  } catch (err) {
    console.error('Toggle certificate error:', err);
    res.status(500).json({ error: 'Failed to update certificate permission.' });
  }
});

router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = await queryOne('SELECT id FROM orders WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: 'Order not found.' });
    }
    await withTransaction(async (tx) => {
      await tx.runSql('DELETE FROM enrollments WHERE order_id = ?', [id]);
      await tx.runSql('DELETE FROM orders WHERE id = ?', [id]);
    });
    res.json({ deleted: true, id });
  } catch (err) {
    console.error('Delete order error:', err);
    res.status(500).json({ error: 'Failed to delete order.' });
  }
});

export default router;
