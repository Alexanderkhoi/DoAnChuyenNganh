import { Router } from 'express';
import { pool } from '../db.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { parseVnDateTime } from '../services/pricing.js';

const router = Router();

router.get('/car-types', async (_req, res) => {
  const { rows } = await pool.query('SELECT id, name, seats, description FROM vehicle_types ORDER BY id ASC');
  return res.json({ carTypes: rows });
});

router.get('/cars', async (req, res) => {
  const q = String(req.query.q || '').trim();
  const brand = String(req.query.brand || '').trim();
  const seats = req.query.seats ? Number(req.query.seats) : null;
  const fuel = String(req.query.fuel || '').trim();
  const transmission = String(req.query.transmission || '').trim();
  const typeId = req.query.typeId ? Number(req.query.typeId) : null;
  const minPrice = req.query.minPrice ? Number(req.query.minPrice) : null;
  const maxPrice = req.query.maxPrice ? Number(req.query.maxPrice) : null;
  const availableOnly = req.query.availableOnly !== 'false';
  const from = req.query.from ? parseVnDateTime(req.query.from) : null;
  const to = req.query.to ? parseVnDateTime(req.query.to) : null;
  const sort = String(req.query.sort || 'default');
  const page = Math.max(1, Number(req.query.page || 1));
  const limit = Math.min(50, Math.max(1, Number(req.query.limit || 9)));

  const conditions = [];
  const params = [];

  if (availableOnly) {
    conditions.push(`v.status = 'AVAILABLE'`);
  } else {
    conditions.push(`v.status <> 'INACTIVE'`);
  }
  if (q) {
    params.push(`%${q}%`);
    conditions.push(`(v.name ILIKE $${params.length} OR v.brand ILIKE $${params.length} OR v.license_plate ILIKE $${params.length})`);
  }
  if (brand && brand !== 'Tất cả') {
    params.push(brand);
    conditions.push(`v.brand = $${params.length}`);
  }
  if (seats) {
    params.push(seats);
    conditions.push(`v.seats = $${params.length}`);
  }
  if (fuel && fuel !== 'Tất cả') {
    params.push(fuel);
    conditions.push(`v.fuel = $${params.length}`);
  }
  if (transmission) {
    params.push(transmission);
    conditions.push(`v.transmission = $${params.length}`);
  }
  if (typeId) {
    params.push(typeId);
    conditions.push(`v.vehicle_type_id = $${params.length}`);
  }
  if (minPrice !== null && !Number.isNaN(minPrice)) {
    params.push(minPrice);
    conditions.push(`v.price_per_day >= $${params.length}`);
  }
  if (maxPrice !== null && !Number.isNaN(maxPrice)) {
    params.push(maxPrice);
    conditions.push(`v.price_per_day <= $${params.length}`);
  }
  const hasRange = Boolean(from && to && !Number.isNaN(from.getTime()) && !Number.isNaN(to.getTime()) && to > from);
  let activeBookingExpr = `EXISTS (SELECT 1 FROM rental_orders o WHERE o.vehicle_id = v.id AND o.status IN ('PENDING_PAYMENT','PAID','RENTING','RETURN_REQUESTED') AND o.end_at > NOW())`;

  if (hasRange) {
    params.push(from.toISOString(), to.toISOString());
    const toIdx = params.length;
    const fromIdx = params.length - 1;
    // Include 1-hour turnaround buffer between consecutive rentals (e.g. 12:00 return -> ready at 13:00)
    activeBookingExpr = `EXISTS (SELECT 1 FROM rental_orders o WHERE o.vehicle_id = v.id AND o.status IN ('PENDING_PAYMENT','PAID','RENTING','RETURN_REQUESTED') AND o.start_at < ($${toIdx}::timestamptz + INTERVAL '1 hour') AND (o.end_at + INTERVAL '1 hour') > $${fromIdx}::timestamptz)`;
    if (availableOnly) {
      conditions.push(`NOT (${activeBookingExpr})`);
    }
  } else if (availableOnly) {
    conditions.push(`NOT (${activeBookingExpr})`);
  }

  const orderBy =
    sort === 'price_asc' ? 'v.price_per_day ASC' : sort === 'price_desc' ? 'v.price_per_day DESC' : 'v.id ASC';
  const whereSql = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const countRes = await pool.query(`SELECT COUNT(*)::int AS total FROM vehicles v ${whereSql}`, params);
  const total = countRes.rows[0].total;

  params.push(limit, (page - 1) * limit);
  const { rows } = await pool.query(
    `SELECT v.*, vt.name AS type_name,
            (${activeBookingExpr}) AS has_active_booking,
            (SELECT COUNT(*)::int FROM rental_orders o WHERE o.vehicle_id = v.id AND o.status = 'COMPLETED') AS trip_count,
            COALESCE((SELECT json_agg(vi.url ORDER BY vi.is_cover DESC, vi.sort_order ASC) FROM vehicle_images vi WHERE vi.vehicle_id = v.id), '[]'::json) AS images
     FROM vehicles v
     LEFT JOIN vehicle_types vt ON vt.id = v.vehicle_type_id
     ${whereSql}
     ORDER BY ${orderBy}
     LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params,
  );

  return res.json({ cars: rows, total, page, totalPages: Math.max(1, Math.ceil(total / limit)) });
});

router.get('/cars/:id', async (req, res) => {
  const key = String(req.params.id || '');
  const isNum = /^\d+$/.test(key);
  const { rows } = await pool.query(
    `SELECT v.*, vt.name AS type_name,
            COALESCE((SELECT json_agg(vi.url ORDER BY vi.is_cover DESC, vi.sort_order ASC) FROM vehicle_images vi WHERE vi.vehicle_id = v.id), '[]'::json) AS images
     FROM vehicles v
     LEFT JOIN vehicle_types vt ON vt.id = v.vehicle_type_id
     WHERE ${isNum ? 'v.id = $1' : 'v.slug = $1'}`,
    [isNum ? Number(key) : key],
  );
  if (!rows[0]) return res.status(404).json({ message: 'Không tìm thấy xe.' });
  return res.json({ car: rows[0] });
});

router.get('/cars/:id/availability', async (req, res) => {
  const key = String(req.params.id || '');
  const isNum = /^\d+$/.test(key);
  const carRes = await pool.query(`SELECT id, status FROM vehicles WHERE ${isNum ? 'id = $1' : 'slug = $1'}`, [
    isNum ? Number(key) : key,
  ]);
  if (!carRes.rows[0]) return res.status(404).json({ message: 'Không tìm thấy xe.' });
  const car = carRes.rows[0];
  if (car.status !== 'AVAILABLE') {
    return res.json({ available: false, reason: 'Xe hiện không sẵn sàng cho thuê.' });
  }
  const from = parseVnDateTime(req.query.from);
  const to = parseVnDateTime(req.query.to);
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime()) || to <= from) {
    return res.status(400).json({ message: 'Khoảng thời gian không hợp lệ.' });
  }
  const [overlap, slotsRes] = await Promise.all([
    pool.query(
      `SELECT start_at, end_at FROM rental_orders
       WHERE vehicle_id = $1 AND status IN ('PENDING_PAYMENT','PAID','RENTING','RETURN_REQUESTED')
         AND start_at < ($3::timestamptz + INTERVAL '1 hour') AND (end_at + INTERVAL '1 hour') > $2::timestamptz
       LIMIT 1`,
      [car.id, from.toISOString(), to.toISOString()],
    ),
    pool.query(
      `SELECT start_at, end_at FROM rental_orders
       WHERE vehicle_id = $1 AND status IN ('PENDING_PAYMENT','PAID','RENTING','RETURN_REQUESTED')
         AND end_at > NOW()
       ORDER BY start_at ASC
       LIMIT 5`,
      [car.id],
    ),
  ]);
  const available = overlap.rowCount === 0;
  return res.json({
    available,
    reason: available ? '' : 'Xe đã có lịch đặt trong khung giờ này (cần tối thiểu 1 giờ chuẩn bị/vệ sinh giữa 2 chuyến).',
    bookedSlots: slotsRes.rows,
  });
});

router.patch('/cars/:id/status', requireAuth, requireRole('ROLE_STAFF', 'ROLE_ADMIN'), async (req, res) => {
  const status = String(req.body.status || '').toUpperCase();
  if (!['AVAILABLE', 'RENTED', 'MAINTENANCE', 'INACTIVE'].includes(status)) {
    return res.status(400).json({ message: 'Trạng thái xe không hợp lệ.' });
  }
  const { rows } = await pool.query(
    'UPDATE vehicles SET status = $2, updated_at = NOW() WHERE id = $1 RETURNING *',
    [Number(req.params.id), status],
  );
  if (!rows[0]) return res.status(404).json({ message: 'Không tìm thấy xe.' });
  return res.json({ car: rows[0] });
});

export default router;
