import { Router } from 'express';
import { pool } from '../db.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

export async function evaluatePromoCode(code, subtotal) {
  const cleanCode = String(code || '').trim().toUpperCase();
  if (!cleanCode) return { discount: 0, promo: null };

  const { rows } = await pool.query(
    `SELECT * FROM promotions WHERE UPPER(promo_code) = $1 LIMIT 1`,
    [cleanCode],
  );
  const promo = rows[0];
  if (!promo) return { error: 'Mã khuyến mãi không tồn tại.' };
  if (!promo.is_active) return { error: 'Mã khuyến mãi đã ngừng áp dụng.' };
  if (promo.end_date && new Date(promo.end_date) < new Date()) {
    return { error: 'Mã khuyến mãi đã hết hạn.' };
  }
  if (Number(subtotal) < Number(promo.min_booking_value || 0)) {
    return { error: `Đơn tối thiểu ${Number(promo.min_booking_value).toLocaleString('vi-VN')}đ để dùng mã này.` };
  }

  let discount = Math.round((Number(subtotal) * Number(promo.discount_percent || 0)) / 100);
  if (promo.max_discount_amount && Number(promo.max_discount_amount) > 0) {
    discount = Math.min(discount, Number(promo.max_discount_amount));
  }
  return { discount, promo };
}

router.get('/promotions', async (_req, res) => {
  const { rows } = await pool.query(
    `SELECT id, promo_code, discount_percent, max_discount_amount, min_booking_value, end_date
     FROM promotions
     WHERE is_active = TRUE AND (end_date IS NULL OR end_date > NOW())
     ORDER BY created_at DESC`,
  );
  return res.json({ promotions: rows });
});

router.post('/promotions/validate', async (req, res) => {
  const code = String(req.body.code || '').trim();
  const subtotal = Number(req.body.subtotal || 0);
  const result = await evaluatePromoCode(code, subtotal);
  if (result.error) return res.status(400).json({ message: result.error });
  return res.json({ discount: result.discount, promo: result.promo });
});

router.get('/admin/promotions', requireAuth, requireRole('ROLE_ADMIN'), async (_req, res) => {
  const { rows } = await pool.query('SELECT * FROM promotions ORDER BY created_at DESC');
  return res.json({ promotions: rows });
});

router.post('/admin/promotions', requireAuth, requireRole('ROLE_ADMIN'), async (req, res) => {
  const promoCode = String(req.body.promoCode || '').trim().toUpperCase();
  const discountPercent = Number(req.body.discountPercent || 0);
  const maxDiscount = Number(req.body.maxDiscountAmount || 0);
  const minBooking = Number(req.body.minBookingValue || 0);
  const endDate = req.body.endDate || null;
  if (!promoCode || discountPercent <= 0 || discountPercent > 100) {
    return res.status(400).json({ message: 'Mã khuyến mãi hoặc % giảm không hợp lệ.' });
  }
  try {
    const { rows } = await pool.query(
      `INSERT INTO promotions (id, promo_code, discount_percent, max_discount_amount, min_booking_value, is_active, end_date, created_at)
       VALUES (gen_random_uuid(), $1, $2, $3, $4, TRUE, $5, NOW()) RETURNING *`,
      [promoCode, discountPercent, maxDiscount, minBooking, endDate],
    );
    return res.status(201).json({ promotion: rows[0] });
  } catch (error) {
    if (error.code === '23505') return res.status(409).json({ message: 'Mã khuyến mãi đã tồn tại.' });
    return res.status(500).json({ message: error.message });
  }
});

router.patch('/admin/promotions/:id', requireAuth, requireRole('ROLE_ADMIN'), async (req, res) => {
  const { rows } = await pool.query(
    `UPDATE promotions SET is_active = COALESCE($2, is_active) WHERE id = $1 RETURNING *`,
    [req.params.id, typeof req.body.isActive === 'boolean' ? req.body.isActive : null],
  );
  if (!rows[0]) return res.status(404).json({ message: 'Không tìm thấy mã khuyến mãi.' });
  return res.json({ promotion: rows[0] });
});

router.delete('/admin/promotions/:id', requireAuth, requireRole('ROLE_ADMIN'), async (req, res) => {
  await pool.query('DELETE FROM promotions WHERE id = $1', [req.params.id]);
  return res.json({ ok: true });
});

export default router;
