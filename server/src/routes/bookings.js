import { Router } from 'express';
import { pool } from '../db.js';
import { requireAuth, requireEkycApproved, requireRole } from '../middleware/auth.js';
import { calculateQuote, parseVnDateTime } from '../services/pricing.js';
import { evaluatePromoCode } from './promotions.js';
import { createNotification } from '../services/notify.js';

const router = Router();

async function getVehicleByIdOrSlug(idOrSlug) {
  const key = String(idOrSlug || '');
  const isNum = /^\d+$/.test(key);
  const { rows } = await pool.query(`SELECT * FROM vehicles WHERE ${isNum ? 'id = $1' : 'slug = $1'}`, [
    isNum ? Number(key) : key,
  ]);
  return rows[0] || null;
}

router.post('/bookings/quote', async (req, res) => {
  const vehicle = await getVehicleByIdOrSlug(req.body.vehicleId);
  if (!vehicle) return res.status(404).json({ message: 'Không tìm thấy xe.' });
  const quote = calculateQuote({
    vehicle,
    startAt: req.body.startAt,
    endAt: req.body.endAt,
    pickupType: req.body.pickupType || 'BRANCH',
  });
  if (quote.error) return res.status(400).json({ message: quote.error });
  if (req.body.promoCode) {
    const promoRes = await evaluatePromoCode(req.body.promoCode, quote.rentalAmount + quote.deliveryFee);
    if (promoRes.error) return res.status(400).json({ message: promoRes.error });
    quote.discount = promoRes.discount;
    quote.totalAmount = Math.max(0, quote.rentalAmount + quote.deliveryFee - promoRes.discount);
    quote.promoCode = promoRes.promo?.promo_code || '';
  }
  return res.json({ quote });
});

router.post('/bookings', requireAuth, async (req, res) => {
  const vehicle = await getVehicleByIdOrSlug(req.body.vehicleId);
  if (!vehicle) return res.status(404).json({ message: 'Không tìm thấy xe.' });
  if (vehicle.status !== 'AVAILABLE') {
    return res.status(409).json({ message: 'Xe hiện không sẵn sàng cho thuê.' });
  }

  const pickupType = req.body.pickupType === 'DELIVERY' ? 'DELIVERY' : 'BRANCH';
  const pickupAddress = String(req.body.pickupAddress || vehicle.location || '').trim();
  const receiverName = (
    req.body.receiverName !== undefined
      ? String(req.body.receiverName)
      : String(req.user.full_name || '')
  ).trim();
  const receiverPhone = (
    req.body.receiverPhone !== undefined
      ? String(req.body.receiverPhone)
      : String(req.user.phone || '')
  ).trim();
  const depositMethod = String(req.body.depositMethod || 'CASH_TRANSFER').trim();
  const rawNote = String(req.body.note || '').trim();

  if (!receiverName || !receiverPhone) {
    return res.status(400).json({ message: 'Vui lòng nhập đầy đủ họ tên và số điện thoại người nhận xe.' });
  }

  const depositMethodLabels = {
    CASH_TRANSFER: 'Cọc tiền mặt / Chuyển khoản',
    CASH: 'Tiền mặt khi nhận xe',
    BANK_TRANSFER: 'Chuyển khoản ngân hàng',
    MOTORBIKE: 'Xe máy + cà vẹt gốc',
  };
  const depositLabel = depositMethodLabels[depositMethod] || depositMethod;
  const structuredNote = [
    `Người nhận: ${receiverName}`,
    `SĐT: ${receiverPhone}`,
    `Hình thức cọc: ${depositLabel}`,
    rawNote ? `Ghi chú: ${rawNote}` : '',
  ]
    .filter(Boolean)
    .join(' · ');

  const quote = calculateQuote({
    vehicle,
    startAt: req.body.startAt,
    endAt: req.body.endAt,
    pickupType,
  });
  if (quote.error) return res.status(400).json({ message: quote.error });
  let promoCode = '';
  if (req.body.promoCode) {
    const promoRes = await evaluatePromoCode(req.body.promoCode, quote.rentalAmount + quote.deliveryFee);
    if (promoRes.error) return res.status(400).json({ message: promoRes.error });
    quote.discount = promoRes.discount;
    quote.totalAmount = Math.max(0, quote.rentalAmount + quote.deliveryFee - promoRes.discount);
    promoCode = promoRes.promo?.promo_code || '';
  }

  const startDate = parseVnDateTime(req.body.startAt);
  const endDate = parseVnDateTime(req.body.endAt);
  if (startDate.getTime() < Date.now() - 5 * 60 * 1000) {
    return res.status(400).json({ message: 'Thời gian nhận xe không được ở trong quá khứ.' });
  }
  const startIso = startDate.toISOString();
  const endIso = endDate.toISOString();
  const timeoutMins = Number(process.env.BOOKING_PAYMENT_TIMEOUT_MINUTES || 15);
  const code = `CR-${new Date().getFullYear()}-${String(Date.now()).slice(-5)}`;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const overlap = await client.query(
      `SELECT 1 FROM rental_orders
       WHERE vehicle_id = $1 AND status IN ('PENDING_PAYMENT','PAID','RENTING','RETURN_REQUESTED')
         AND start_at < ($3::timestamptz + INTERVAL '1 hour') AND (end_at + INTERVAL '1 hour') > $2::timestamptz
       FOR UPDATE`,
      [vehicle.id, startIso, endIso],
    );
    if (overlap.rowCount) {
      await client.query('ROLLBACK');
      return res.status(409).json({
        message: 'Xe đã có lịch đặt trùng khoảng thời gian này (cần tối thiểu 1 giờ vệ sinh/chuẩn bị giữa 2 chuyến).',
      });
    }

    const { rows } = await client.query(
      `INSERT INTO rental_orders
       (code, user_id, vehicle_id, start_at, end_at, pickup_type, pickup_address, days, price_per_day, rental_amount, delivery_fee, discount, total_amount, deposit_amount, promo_code, note, status, expires_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,'PENDING_PAYMENT', NOW() + ($17 || ' minutes')::interval)
       RETURNING *`,
      [
        code,
        req.user.id,
        vehicle.id,
        startIso,
        endIso,
        pickupType,
        pickupAddress,
        quote.days,
        quote.pricePerDay,
        quote.rentalAmount,
        quote.deliveryFee,
        quote.discount,
        quote.totalAmount,
        quote.depositAmount,
        promoCode,
        structuredNote,
        String(timeoutMins),
      ],
    );

    const profileRes = await client.query('SELECT ekyc_status FROM customer_profiles WHERE user_id = $1', [req.user.id]);
    const ekycStatus = profileRes.rows[0]?.ekyc_status || 'NONE';
    const requiresEkyc = ekycStatus !== 'APPROVED';

    await client.query(
      `INSERT INTO order_events (order_id, to_status, actor_id, note) VALUES ($1, 'PENDING_PAYMENT', $2, $3)`,
      [
        rows[0].id,
        req.user.id,
        requiresEkyc ? 'Khách hàng tạo đơn thuê (chờ xác thực eKYC)' : 'Khách hàng tạo đơn thuê',
      ],
    );
    await client.query('COMMIT');
    await createNotification(
      req.user.id,
      requiresEkyc ? 'Đơn thuê đang chờ xác thực eKYC' : 'Đặt xe thành công',
      requiresEkyc
        ? `Đơn ${code} đã được lưu vào Đơn thuê của tôi. Vui lòng hoàn tất xác thực eKYC để thanh toán.`
        : `Đơn ${code} đã được tạo. Vui lòng thanh toán để giữ xe.`,
      'BOOKING',
    );
    return res.status(201).json({ order: rows[0], requiresEkyc, ekycStatus });
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    return res.status(500).json({ message: error.message });
  } finally {
    client.release();
  }
});

router.get('/bookings/me', requireAuth, async (req, res) => {
  const status = String(req.query.status || '').toUpperCase();
  const params = [req.user.id];
  let statusSql = '';
  if (status && status !== 'ALL') {
    params.push(status);
    statusSql = `AND o.status = $2`;
  }
  const { rows } = await pool.query(
    `SELECT o.*, v.name AS vehicle_name, v.slug AS vehicle_slug, v.seats, v.transmission, v.fuel,
            (SELECT url FROM vehicle_images vi WHERE vi.vehicle_id = v.id ORDER BY vi.is_cover DESC LIMIT 1) AS vehicle_image
     FROM rental_orders o
     JOIN vehicles v ON v.id = o.vehicle_id
     WHERE o.user_id = $1 ${statusSql}
     ORDER BY o.created_at DESC`,
    params,
  );
  return res.json({ orders: rows });
});

router.get('/bookings', requireAuth, requireRole('ROLE_STAFF', 'ROLE_ADMIN'), async (req, res) => {
  const status = String(req.query.status || '').toUpperCase();
  const q = String(req.query.q || '').trim();
  const conditions = [];
  const params = [];
  if (status && status !== 'ALL') {
    params.push(status);
    conditions.push(`o.status = $${params.length}`);
  }
  if (q) {
    params.push(`%${q}%`);
    conditions.push(`(o.code ILIKE $${params.length} OR u.full_name ILIKE $${params.length} OR v.license_plate ILIKE $${params.length})`);
  }
  const whereSql = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const { rows } = await pool.query(
    `SELECT o.*, u.full_name AS customer_name, u.phone AS customer_phone, v.name AS vehicle_name, v.license_plate
     FROM rental_orders o
     JOIN users u ON u.id = o.user_id
     JOIN vehicles v ON v.id = o.vehicle_id
     ${whereSql}
     ORDER BY o.created_at DESC`,
    params,
  );
  return res.json({ orders: rows });
});

router.get('/bookings/:id', requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  const { rows } = await pool.query(
    `SELECT o.*, u.full_name AS customer_name, u.email AS customer_email, u.phone AS customer_phone,
            v.name AS vehicle_name, v.slug AS vehicle_slug, v.license_plate, v.seats, v.transmission, v.fuel,
            (SELECT url FROM vehicle_images vi WHERE vi.vehicle_id = v.id ORDER BY vi.is_cover DESC LIMIT 1) AS vehicle_image
     FROM rental_orders o
     JOIN users u ON u.id = o.user_id
     JOIN vehicles v ON v.id = o.vehicle_id
     WHERE o.id = $1`,
    [id],
  );
  const order = rows[0];
  if (!order) return res.status(404).json({ message: 'Không tìm thấy đơn thuê.' });
  const isStaff = ['ROLE_STAFF', 'ROLE_ADMIN'].includes(req.user.role);
  if (!isStaff && String(order.user_id) !== String(req.user.id)) {
    return res.status(403).json({ message: 'Bạn không có quyền xem đơn thuê này.' });
  }

  const [eventsRes, requestsRes, handoverRes, paymentsRes] = await Promise.all([
    pool.query('SELECT * FROM order_events WHERE order_id = $1 ORDER BY created_at ASC', [id]),
    pool.query('SELECT * FROM order_requests WHERE order_id = $1 ORDER BY created_at DESC', [id]),
    pool.query('SELECT * FROM order_handovers WHERE order_id = $1', [id]),
    pool.query('SELECT * FROM payment_transactions WHERE order_id = $1 ORDER BY created_at DESC', [id]),
  ]);

  return res.json({
    order,
    events: eventsRes.rows,
    requests: requestsRes.rows,
    handover: handoverRes.rows[0] || null,
    payments: paymentsRes.rows,
  });
});

router.post('/bookings/:id/requests', requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  const type = String(req.body.type || '').toUpperCase();
  if (!['CANCEL', 'EXTEND', 'RETURN'].includes(type)) {
    return res.status(400).json({ message: 'Loại yêu cầu không hợp lệ.' });
  }

  const orderRes = await pool.query('SELECT * FROM rental_orders WHERE id = $1 AND user_id = $2', [id, req.user.id]);
  const order = orderRes.rows[0];
  if (!order) return res.status(404).json({ message: 'Không tìm thấy đơn thuê.' });

  let extraAmount = 0;
  let newEndAt = null;
  if (type === 'EXTEND') {
    const newEnd = new Date(req.body.newEndAt);
    if (Number.isNaN(newEnd.getTime()) || newEnd <= new Date(order.end_at)) {
      return res.status(400).json({ message: 'Thời gian trả xe mới phải sau thời gian trả hiện tại.' });
    }
    const extraHours = (newEnd.getTime() - new Date(order.end_at).getTime()) / (1000 * 60 * 60);
    const extraDays = Math.max(1, Math.ceil(extraHours / 24));
    extraAmount = extraDays * Number(order.price_per_day || 0);
    newEndAt = newEnd.toISOString();
  }

  if (type === 'RETURN' && order.status !== 'RENTING') {
    return res.status(409).json({ message: 'Chỉ có thể gửi yêu cầu trả xe khi đơn đang ở trạng thái Đang thuê.' });
  }

  const { rows } = await pool.query(
    `INSERT INTO order_requests (order_id, user_id, type, reason, note, new_end_at, extra_amount)
     VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
    [id, req.user.id, type, String(req.body.reason || ''), String(req.body.note || ''), newEndAt, extraAmount],
  );

  if (type === 'RETURN' && order.status === 'RENTING') {
    await pool.query(`UPDATE rental_orders SET status = 'RETURN_REQUESTED', updated_at = NOW() WHERE id = $1`, [id]);
    await pool.query(
      `INSERT INTO order_events (order_id, from_status, to_status, actor_id, note) VALUES ($1, 'RENTING', 'RETURN_REQUESTED', $2, 'Khách gửi yêu cầu trả xe')`,
      [id, req.user.id],
    );
  }

  return res.status(201).json({ request: rows[0] });
});

router.post('/bookings/:id/return-request', requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  const orderRes = await pool.query('SELECT * FROM rental_orders WHERE id = $1 AND user_id = $2', [id, req.user.id]);
  const order = orderRes.rows[0];
  if (!order) return res.status(404).json({ message: 'Không tìm thấy đơn thuê.' });
  if (order.status !== 'RENTING') {
    return res.status(409).json({ message: 'Chỉ có thể gửi yêu cầu trả xe khi đơn đang ở trạng thái Đang thuê.' });
  }

  const { rows } = await pool.query(
    `INSERT INTO order_requests (order_id, user_id, type, reason, note)
     VALUES ($1,$2,'RETURN',$3,$4) RETURNING *`,
    [id, req.user.id, String(req.body.reason || 'Khách gửi yêu cầu trả xe'), String(req.body.note || '')],
  );
  await pool.query(`UPDATE rental_orders SET status = 'RETURN_REQUESTED', updated_at = NOW() WHERE id = $1`, [id]);
  await pool.query(
    `INSERT INTO order_events (order_id, from_status, to_status, actor_id, note) VALUES ($1, 'RENTING', 'RETURN_REQUESTED', $2, 'Khách gửi yêu cầu trả xe')`,
    [id, req.user.id],
  );
  return res.status(201).json({ request: rows[0] });
});

router.patch('/booking-requests/:id', requireAuth, requireRole('ROLE_STAFF', 'ROLE_ADMIN'), async (req, res) => {
  const reqId = Number(req.params.id);
  const approve = Boolean(req.body.approve);
  const adminNote = String(req.body.note || '').trim();

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const rRes = await client.query('SELECT * FROM order_requests WHERE id = $1 FOR UPDATE', [reqId]);
    const requestRow = rRes.rows[0];
    if (!requestRow) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Không tìm thấy yêu cầu.' });
    }
    const nextStatus = approve ? 'APPROVED' : 'REJECTED';
    await client.query(
      'UPDATE order_requests SET status = $2, handled_by = $3, handled_at = NOW(), admin_note = $4 WHERE id = $1',
      [reqId, nextStatus, req.user.id, adminNote],
    );

    if (approve && requestRow.type === 'CANCEL') {
      await client.query(`UPDATE rental_orders SET status = 'CANCELLED', updated_at = NOW() WHERE id = $1`, [requestRow.order_id]);
      await client.query(
        `INSERT INTO order_events (order_id, to_status, actor_id, note) VALUES ($1, 'CANCELLED', $2, 'Duyệt yêu cầu hủy đơn')`,
        [requestRow.order_id, req.user.id],
      );
    } else if (approve && requestRow.type === 'EXTEND' && requestRow.new_end_at) {
      await client.query(
        `UPDATE rental_orders SET end_at = $2, total_amount = total_amount + $3, updated_at = NOW() WHERE id = $1`,
        [requestRow.order_id, requestRow.new_end_at, requestRow.extra_amount],
      );
      await client.query(
        `INSERT INTO order_events (order_id, to_status, actor_id, note) VALUES ($1, 'RENTING', $2, 'Duyệt yêu cầu gia hạn thuê xe')`,
        [requestRow.order_id, req.user.id],
      );
    }
    await client.query('COMMIT');
    await createNotification(
      requestRow.user_id,
      approve ? 'Yêu cầu đơn thuê đã được duyệt' : 'Yêu cầu đơn thuê bị từ chối',
      approve
        ? `Yêu cầu ${requestRow.type === 'CANCEL' ? 'hủy đơn' : requestRow.type === 'EXTEND' ? 'gia hạn' : 'trả xe'} của bạn đã được chấp thuận.`
        : `Yêu cầu ${requestRow.type === 'CANCEL' ? 'hủy đơn' : requestRow.type === 'EXTEND' ? 'gia hạn' : 'trả xe'} không được chấp thuận.`,
      'BOOKING',
    );
    return res.json({ ok: true, status: nextStatus });
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    return res.status(500).json({ message: error.message });
  } finally {
    client.release();
  }
});

router.post('/bookings/:id/handover', requireAuth, requireRole('ROLE_STAFF', 'ROLE_ADMIN'), async (req, res) => {
  const id = Number(req.params.id);
  const orderRes = await pool.query('SELECT * FROM rental_orders WHERE id = $1', [id]);
  const order = orderRes.rows[0];
  if (!order) return res.status(404).json({ message: 'Không tìm thấy đơn thuê.' });
  if (order.status !== 'PAID') {
    return res.status(409).json({ message: 'Chỉ có thể bàn giao xe cho đơn đã thanh toán.' });
  }

  await pool.query(
    `INSERT INTO order_handovers (order_id, pickup_at, pickup_odo, pickup_fuel, pickup_notes, pickup_staff_id)
     VALUES ($1, NOW(), $2, $3, $4, $5)
     ON CONFLICT (order_id) DO UPDATE SET pickup_at = NOW(), pickup_odo = EXCLUDED.pickup_odo, pickup_fuel = EXCLUDED.pickup_fuel, pickup_notes = EXCLUDED.pickup_notes, pickup_staff_id = EXCLUDED.pickup_staff_id`,
    [id, Number(req.body.odo || 0), String(req.body.fuel || '100%'), String(req.body.notes || ''), req.user.id],
  );
  await pool.query(`UPDATE rental_orders SET status = 'RENTING', updated_at = NOW() WHERE id = $1`, [id]);
  await pool.query(`UPDATE vehicles SET status = 'RENTED', updated_at = NOW() WHERE id = $1`, [order.vehicle_id]);
  await pool.query(
    `INSERT INTO order_events (order_id, from_status, to_status, actor_id, note) VALUES ($1, $2, 'RENTING', $3, 'Đã bàn giao xe cho khách')`,
    [id, order.status, req.user.id],
  );
  await createNotification(
    order.user_id,
    'Đã bàn giao xe',
    `Đơn ${order.code} đã được bàn giao xe. Chúc bạn có chuyến đi an toàn.`,
    'BOOKING',
  );
  return res.json({ ok: true });
});

router.post('/bookings/:id/return', requireAuth, requireRole('ROLE_STAFF', 'ROLE_ADMIN'), async (req, res) => {
  const id = Number(req.params.id);
  const orderRes = await pool.query('SELECT * FROM rental_orders WHERE id = $1', [id]);
  const order = orderRes.rows[0];
  if (!order) return res.status(404).json({ message: 'Không tìm thấy đơn thuê.' });
  if (!['RENTING', 'RETURN_REQUESTED'].includes(order.status)) {
    return res.status(409).json({ message: 'Chỉ có thể xác nhận trả xe khi đơn đang thuê hoặc đang yêu cầu trả xe.' });
  }

  const postReturnVehicleStatus = ['AVAILABLE', 'MAINTENANCE'].includes(req.body.postReturnVehicleStatus)
    ? req.body.postReturnVehicleStatus
    : 'AVAILABLE';
  const extraFeeTotal = Math.max(0, Number(req.body.extraFeeTotal || 0));
  const depositRefund = Math.max(0, Number(order.deposit_amount || 0) - extraFeeTotal);

  await pool.query(
    `INSERT INTO order_handovers (order_id, return_at, return_odo, return_fuel, return_cleanliness, extra_fee_total, deposit_refund, return_notes, return_staff_id)
     VALUES ($1, NOW(), $2, $3, $4, $5, $6, $7, $8)
     ON CONFLICT (order_id) DO UPDATE SET return_at = NOW(), return_odo = EXCLUDED.return_odo, return_fuel = EXCLUDED.return_fuel, return_cleanliness = EXCLUDED.return_cleanliness, extra_fee_total = EXCLUDED.extra_fee_total, deposit_refund = EXCLUDED.deposit_refund, return_notes = EXCLUDED.return_notes, return_staff_id = EXCLUDED.return_staff_id`,
    [
      id,
      Number(req.body.odo || 0),
      String(req.body.fuel || '100%'),
      String(req.body.cleanliness || 'Sạch sẽ'),
      extraFeeTotal,
      depositRefund,
      String(req.body.notes || ''),
      req.user.id,
    ],
  );
  await pool.query(`UPDATE rental_orders SET status = 'COMPLETED', updated_at = NOW() WHERE id = $1`, [id]);
  await pool.query(`UPDATE vehicles SET status = $2, updated_at = NOW() WHERE id = $1`, [order.vehicle_id, postReturnVehicleStatus]);
  await pool.query(
    `UPDATE order_requests SET status = 'APPROVED', handled_by = $2, handled_at = NOW()
     WHERE order_id = $1 AND type = 'RETURN' AND status = 'PENDING'`,
    [id, req.user.id],
  );
  const vehicleStatusLabel = postReturnVehicleStatus === 'MAINTENANCE' ? 'Bảo trì / Vệ sinh' : 'Sẵn sàng cho thuê';
  await pool.query(
    `INSERT INTO order_events (order_id, from_status, to_status, actor_id, note) VALUES ($1, $2, 'COMPLETED', $3, $4)`,
    [id, order.status, req.user.id, `Đã xác nhận trả xe & hoàn cọc ${depositRefund.toLocaleString('vi-VN')}đ (Trạng thái xe: ${vehicleStatusLabel})`],
  );
  await createNotification(
    order.user_id,
    'Hoàn tất trả xe & hoàn cọc',
    `Đơn ${order.code} đã hoàn tất trả xe. Tiền cọc hoàn lại: ${depositRefund.toLocaleString('vi-VN')}đ.`,
    'BOOKING',
  );
  return res.json({ ok: true, depositRefund, postReturnVehicleStatus });
});

export default router;
