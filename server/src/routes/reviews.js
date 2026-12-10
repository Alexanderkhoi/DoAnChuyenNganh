import { Router } from 'express';
import { pool } from '../db.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

router.get('/cars/:id/reviews', async (req, res) => {
  const key = String(req.params.id || '');
  const isNum = /^\d+$/.test(key);
  const vRes = await pool.query(`SELECT id FROM vehicles WHERE ${isNum ? 'id = $1' : 'slug = $1'}`, [
    isNum ? Number(key) : key,
  ]);
  if (!vRes.rows[0]) return res.status(404).json({ message: 'Không tìm thấy xe.' });
  const vehicleId = vRes.rows[0].id;

  const { rows } = await pool.query(
    `SELECT id, user_id, vehicle_id, order_id, parent_id, author_name, rating, comment, created_at
     FROM reviews
     WHERE vehicle_id = $1
     ORDER BY created_at DESC`,
    [vehicleId],
  );

  const topLevel = rows.filter((r) => !r.parent_id);
  const replies = rows.filter((r) => r.parent_id);
  const avg = topLevel.length
    ? Number((topLevel.reduce((acc, r) => acc + Number(r.rating || 0), 0) / topLevel.length).toFixed(1))
    : 0;

  return res.json({
    reviews: topLevel.map((r) => ({
      ...r,
      replies: replies.filter((rep) => String(rep.parent_id) === String(r.id)),
    })),
    averageRating: avg,
    totalReviews: topLevel.length,
  });
});

router.post('/cars/:id/reviews', requireAuth, async (req, res) => {
  const vehicleId = Number(req.params.id);
  const rating = Number(req.body.rating || 5);
  const comment = String(req.body.comment || '').trim();
  if (rating < 1 || rating > 5 || !comment) {
    return res.status(400).json({ message: 'Vui lòng chọn số sao (1-5) và nhập nội dung đánh giá.' });
  }

  const completedOrder = await pool.query(
    `SELECT id FROM rental_orders WHERE user_id = $1 AND vehicle_id = $2 AND status = 'COMPLETED' ORDER BY created_at DESC LIMIT 1`,
    [req.user.id, vehicleId],
  );
  if (!completedOrder.rowCount) {
    return res.status(403).json({ message: 'Bạn cần hoàn thành ít nhất một chuyến thuê xe này để đánh giá.' });
  }

  const { rows } = await pool.query(
    `INSERT INTO reviews (id, user_id, vehicle_id, order_id, author_name, rating, comment, created_at)
     VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, $6, NOW()) RETURNING *`,
    [req.user.id, vehicleId, completedOrder.rows[0].id, req.user.full_name, rating, comment],
  );
  return res.status(201).json({ review: rows[0] });
});

router.post('/reviews/:id/reply', requireAuth, requireRole('ROLE_STAFF', 'ROLE_ADMIN'), async (req, res) => {
  const comment = String(req.body.comment || '').trim();
  if (!comment) return res.status(400).json({ message: 'Nội dung phản hồi không được để trống.' });
  const parentRes = await pool.query('SELECT id, vehicle_id FROM reviews WHERE id = $1', [req.params.id]);
  if (!parentRes.rows[0]) return res.status(404).json({ message: 'Không tìm thấy đánh giá.' });

  const { rows } = await pool.query(
    `INSERT INTO reviews (id, user_id, vehicle_id, parent_id, author_name, rating, comment, created_at)
     VALUES (gen_random_uuid(), $1, $2, $3, $4, 5, $5, NOW()) RETURNING *`,
    [req.user.id, parentRes.rows[0].vehicle_id, parentRes.rows[0].id, `${req.user.full_name} (CARRENT AI)`, comment],
  );
  return res.status(201).json({ reply: rows[0] });
});

export default router;
