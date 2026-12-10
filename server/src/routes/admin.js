import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { pool } from '../db.js';
import { publicUser, requireAuth, requireRole } from '../middleware/auth.js';
import { uploadImage } from '../middleware/upload.js';
import { saveUploadedImage } from '../services/storage.js';

const router = Router();
const VALID_ROLES = ['ROLE_CUSTOMER', 'ROLE_STAFF', 'ROLE_ADMIN'];

router.get('/staff/customers', requireAuth, requireRole('ROLE_STAFF', 'ROLE_ADMIN'), async (req, res) => {
  const q = String(req.query.q || '').trim();
  const params = [];
  let searchSql = '';
  if (q) {
    params.push(`%${q}%`);
    searchSql = `AND (u.full_name ILIKE $1 OR u.email ILIKE $1 OR u.phone ILIKE $1)`;
  }
  const { rows } = await pool.query(
    `SELECT u.id, u.full_name, u.email, u.phone, u.role, u.is_active, u.created_at,
            COALESCE((SELECT status FROM ekyc_submissions e WHERE e.user_id = u.id ORDER BY e.created_at DESC LIMIT 1), 'NONE') AS ekyc_status
     FROM users u
     WHERE u.role = 'ROLE_CUSTOMER' ${searchSql}
     ORDER BY u.created_at DESC`,
    params,
  );
  return res.json({ customers: rows });
});

router.get('/staff/overview', requireAuth, requireRole('ROLE_STAFF', 'ROLE_ADMIN'), async (_req, res) => {
  const [carsRes, ordersRes, ekycRes] = await Promise.all([
    pool.query(`SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE status = 'AVAILABLE')::int AS available FROM vehicles`),
    pool.query(`SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE status = 'PAID')::int AS pending_handover FROM rental_orders`),
    pool.query(`SELECT COUNT(*)::int AS pending FROM ekyc_submissions WHERE status = 'PENDING'`),
  ]);
  return res.json({
    stats: {
      totalCars: carsRes.rows[0]?.total || 0,
      availableCars: carsRes.rows[0]?.available || 0,
      totalBookings: ordersRes.rows[0]?.total || 0,
      pendingHandover: ordersRes.rows[0]?.pending_handover || 0,
      pendingEkyc: ekycRes.rows[0]?.pending || 0,
    },
  });
});

router.get('/admin/users', requireAuth, requireRole('ROLE_ADMIN'), async (req, res) => {
  const q = String(req.query.q || '').trim();
  const role = String(req.query.role || '').trim();
  const conditions = [];
  const params = [];
  if (q) {
    params.push(`%${q}%`);
    conditions.push(`(u.full_name ILIKE $${params.length} OR u.email ILIKE $${params.length} OR u.phone ILIKE $${params.length})`);
  }
  if (role && VALID_ROLES.includes(role)) {
    params.push(role);
    conditions.push(`u.role = $${params.length}`);
  }
  const whereSql = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const { rows } = await pool.query(
    `SELECT u.id, u.full_name, u.email, u.phone, u.role, u.is_active, u.created_at,
            COALESCE((SELECT status FROM ekyc_submissions e WHERE e.user_id = u.id ORDER BY e.created_at DESC LIMIT 1), 'NONE') AS ekyc_status
     FROM users u
     ${whereSql}
     ORDER BY u.created_at DESC`,
    params,
  );
  return res.json({
    users: rows.map((row) => ({ ...publicUser(row), ekycStatus: row.ekyc_status, createdAt: row.created_at })),
  });
});

router.post('/admin/users', requireAuth, requireRole('ROLE_ADMIN'), async (req, res) => {
  const fullName = String(req.body.fullName || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const phone = String(req.body.phone || '').trim();
  const role = VALID_ROLES.includes(req.body.role) ? req.body.role : 'ROLE_STAFF';
  const password = String(req.body.password || 'Carrent@2026');
  if (fullName.length < 2 || !/^\S+@\S+\.\S+$/.test(email)) {
    return res.status(400).json({ message: 'Vui lòng nhập họ tên và email hợp lệ.' });
  }
  const passwordHash = await bcrypt.hash(password, 12);
  try {
    const { rows } = await pool.query(
      `INSERT INTO users (full_name, email, phone, password_hash, role)
       VALUES ($1,$2,$3,$4,$5)
       RETURNING id, full_name, email, phone, role, is_active, created_at`,
      [fullName, email, phone, passwordHash, role],
    );
    return res.status(201).json({ user: { ...publicUser(rows[0]), createdAt: rows[0].created_at } });
  } catch (error) {
    if (error.code === '23505') return res.status(409).json({ message: 'Email đã tồn tại.' });
    return res.status(500).json({ message: error.message });
  }
});

router.patch('/admin/users/:id/role', requireAuth, requireRole('ROLE_ADMIN'), async (req, res) => {
  const targetId = String(req.params.id || '').trim();
  const nextRole = String(req.body.role || '').trim();
  if (!VALID_ROLES.includes(nextRole)) return res.status(400).json({ message: 'Vai trò không hợp lệ.' });
  if (targetId === String(req.user.id)) return res.status(400).json({ message: 'Không thể tự đổi vai trò.' });
  const { rows } = await pool.query(
    'UPDATE users SET role = $2 WHERE id = $1 RETURNING id, full_name, email, phone, role, is_active, created_at',
    [targetId, nextRole],
  );
  if (!rows[0]) return res.status(404).json({ message: 'Không tìm thấy tài khoản.' });
  return res.json({ user: { ...publicUser(rows[0]), createdAt: rows[0].created_at } });
});

router.patch('/admin/users/:id/status', requireAuth, requireRole('ROLE_ADMIN'), async (req, res) => {
  const targetId = String(req.params.id || '').trim();
  if (typeof req.body.isActive !== 'boolean') return res.status(400).json({ message: 'Trạng thái không hợp lệ.' });
  if (targetId === String(req.user.id)) return res.status(400).json({ message: 'Không thể tự khóa tài khoản.' });
  const { rows } = await pool.query(
    'UPDATE users SET is_active = $2 WHERE id = $1 RETURNING id, full_name, email, phone, role, is_active, created_at',
    [targetId, req.body.isActive],
  );
  if (!rows[0]) return res.status(404).json({ message: 'Không tìm thấy tài khoản.' });
  return res.json({ user: { ...publicUser(rows[0]), createdAt: rows[0].created_at } });
});

router.post('/admin/car-types', requireAuth, requireRole('ROLE_ADMIN'), async (req, res) => {
  const name = String(req.body.name || '').trim();
  if (!name) return res.status(400).json({ message: 'Tên loại xe không được để trống.' });
  const { rows } = await pool.query(
    'INSERT INTO vehicle_types (name, seats, description) VALUES ($1, $2, $3) RETURNING *',
    [name, Number(req.body.seats || 5), String(req.body.description || '')],
  );
  return res.status(201).json({ carType: rows[0] });
});

router.patch('/admin/car-types/:id', requireAuth, requireRole('ROLE_ADMIN'), async (req, res) => {
  const { rows } = await pool.query(
    'UPDATE vehicle_types SET name = $2, seats = $3, description = $4 WHERE id = $1 RETURNING *',
    [Number(req.params.id), String(req.body.name || '').trim(), Number(req.body.seats || 5), String(req.body.description || '')],
  );
  if (!rows[0]) return res.status(404).json({ message: 'Không tìm thấy loại xe.' });
  return res.json({ carType: rows[0] });
});

router.delete('/admin/car-types/:id', requireAuth, requireRole('ROLE_ADMIN'), async (req, res) => {
  await pool.query('DELETE FROM vehicle_types WHERE id = $1', [Number(req.params.id)]);
  return res.json({ ok: true });
});

router.post('/admin/cars', requireAuth, requireRole('ROLE_ADMIN'), uploadImage.array('images', 5), async (req, res) => {
  const name = String(req.body.name || '').trim();
  const brand = String(req.body.brand || '').trim();
  if (!name || !brand) return res.status(400).json({ message: 'Vui lòng nhập tên xe và hãng xe.' });
  const slug = `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString().slice(-4)}`;

  const { rows } = await pool.query(
    `INSERT INTO vehicles (vehicle_type_id, brand, model, name, slug, license_plate, year, seats, transmission, fuel, location, price_per_day, deposit_amount, delivery_fee, description, status)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16) RETURNING *`,
    [
      req.body.vehicleTypeId ? Number(req.body.vehicleTypeId) : null,
      brand,
      String(req.body.model || name),
      name,
      slug,
      req.body.licensePlate ? String(req.body.licensePlate).trim() : null,
      Number(req.body.year || 2025),
      Number(req.body.seats || 5),
      String(req.body.transmission || 'Số tự động'),
      String(req.body.fuel || 'Xăng'),
      String(req.body.location || 'Hải Châu, Đà Nẵng'),
      Number(req.body.pricePerDay || 0),
      Number(req.body.depositAmount || 3000000),
      Number(req.body.deliveryFee || 100000),
      String(req.body.description || ''),
      String(req.body.status || 'AVAILABLE'),
    ],
  );

  const car = rows[0];
  const files = req.files || [];
  for (let i = 0; i < files.length; i += 1) {
    const saved = await saveUploadedImage(files[i], `cars/${car.id}`);
    await pool.query(
      'INSERT INTO vehicle_images (vehicle_id, url, public_id, sort_order, is_cover) VALUES ($1,$2,$3,$4,$5)',
      [car.id, saved.url, saved.publicId, i, i === 0],
    );
  }
  return res.status(201).json({ car });
});

router.patch('/admin/cars/:id', requireAuth, requireRole('ROLE_ADMIN'), async (req, res) => {
  const id = Number(req.params.id);
  const { rows } = await pool.query(
    `UPDATE vehicles
     SET name = COALESCE($2, name),
         brand = COALESCE($3, brand),
         license_plate = COALESCE($4, license_plate),
         seats = COALESCE($5, seats),
         transmission = COALESCE($6, transmission),
         fuel = COALESCE($7, fuel),
         price_per_day = COALESCE($8, price_per_day),
         deposit_amount = COALESCE($9, deposit_amount),
         status = COALESCE($10, status),
         description = COALESCE($11, description),
         vehicle_type_id = COALESCE($12, vehicle_type_id),
         location = COALESCE($13, location),
         updated_at = NOW()
     WHERE id = $1 RETURNING *`,
    [
      id,
      req.body.name || null,
      req.body.brand || null,
      req.body.licensePlate || null,
      req.body.seats ? Number(req.body.seats) : null,
      req.body.transmission || null,
      req.body.fuel || null,
      req.body.pricePerDay !== undefined ? Number(req.body.pricePerDay) : null,
      req.body.depositAmount !== undefined ? Number(req.body.depositAmount) : null,
      req.body.status || null,
      req.body.description || null,
      req.body.vehicleTypeId ? Number(req.body.vehicleTypeId) : null,
      req.body.location || null,
    ],
  );
  if (!rows[0]) return res.status(404).json({ message: 'Không tìm thấy xe.' });
  return res.json({ car: rows[0] });
});

router.delete('/admin/cars/:id', requireAuth, requireRole('ROLE_ADMIN'), async (req, res) => {
  const id = Number(req.params.id);
  const activeOrders = await pool.query(
    `SELECT 1 FROM rental_orders WHERE vehicle_id = $1 AND status IN ('PENDING_PAYMENT','PAID','RENTING','RETURN_REQUESTED') LIMIT 1`,
    [id],
  );
  if (activeOrders.rowCount) {
    return res.status(409).json({ message: 'Không thể xóa xe đang có đơn thuê.' });
  }
  await pool.query('DELETE FROM vehicles WHERE id = $1', [id]);
  return res.json({ ok: true });
});

router.get('/admin/reports/summary', requireAuth, requireRole('ROLE_ADMIN'), async (req, res) => {
  const from = req.query.from ? new Date(String(req.query.from)).toISOString() : new Date(Date.now() - 30 * 86400000).toISOString();
  const to = req.query.to ? new Date(String(req.query.to)).toISOString() : new Date().toISOString();

  const [kpiRes, statusRes, topCarsRes, byTypeRes, recentOrdersRes, recentTxRes, pendingEkycRes] = await Promise.all([
    pool.query(
      `SELECT
         COALESCE(SUM(total_amount) FILTER (WHERE status = 'COMPLETED'), 0)::bigint AS completed_revenue,
         COUNT(*) FILTER (WHERE status = 'COMPLETED')::int AS completed_orders,
         COUNT(*)::int AS total_orders,
         COALESCE(AVG(total_amount) FILTER (WHERE status = 'COMPLETED'), 0)::bigint AS avg_order_value
       FROM rental_orders
       WHERE created_at BETWEEN $1 AND $2`,
      [from, to],
    ),
    pool.query(
      `SELECT status, COUNT(*)::int AS count FROM rental_orders GROUP BY status`,
    ),
    pool.query(
      `SELECT v.id, v.name, v.license_plate, COUNT(o.id)::int AS order_count, COALESCE(SUM(o.total_amount), 0)::bigint AS revenue
       FROM vehicles v
       LEFT JOIN rental_orders o ON o.vehicle_id = v.id AND o.status = 'COMPLETED'
       GROUP BY v.id
       ORDER BY revenue DESC, order_count DESC
       LIMIT 5`,
    ),
    pool.query(
      `SELECT vt.name, COUNT(o.id)::int AS count
       FROM vehicle_types vt
       LEFT JOIN vehicles v ON v.vehicle_type_id = vt.id
       LEFT JOIN rental_orders o ON o.vehicle_id = v.id
       GROUP BY vt.id
       ORDER BY count DESC`,
    ),
    pool.query(
      `SELECT o.id, o.code, o.total_amount, o.status, o.created_at, u.full_name AS customer_name, v.name AS vehicle_name
       FROM rental_orders o
       JOIN users u ON u.id = o.user_id
       JOIN vehicles v ON v.id = o.vehicle_id
       ORDER BY o.created_at DESC LIMIT 6`,
    ),
    pool.query(
      `SELECT p.id, p.txn_ref, p.amount, p.status, p.created_at, o.code AS order_code, u.full_name AS customer_name
       FROM payment_transactions p
       JOIN rental_orders o ON o.id = p.order_id
       JOIN users u ON u.id = o.user_id
       ORDER BY p.created_at DESC LIMIT 5`,
    ),
    pool.query(
      `SELECT e.id, e.code, e.full_name, e.created_at
       FROM ekyc_submissions e WHERE e.status = 'PENDING' ORDER BY e.created_at ASC LIMIT 5`,
    ),
  ]);

  const fleetRes = await pool.query(
    `SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE status = 'RENTED')::int AS rented FROM vehicles`,
  );

  return res.json({
    kpi: kpiRes.rows[0],
    fleet: fleetRes.rows[0],
    ordersByStatus: statusRes.rows,
    topCars: topCarsRes.rows,
    byType: byTypeRes.rows,
    recentOrders: recentOrdersRes.rows,
    recentTransactions: recentTxRes.rows,
    pendingEkyc: pendingEkycRes.rows,
  });
});

export default router;
