import { Router } from 'express';
import { pool } from '../db.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { buildVnpayUrl, isVnpayConfigured, verifyVnpaySignature } from '../services/payments/vnpay.js';
import { createNotification } from '../services/notify.js';

const router = Router();

async function markPaymentSuccess(txnRef, providerTxnNo = '', responseCode = '00', raw = {}) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const txRes = await client.query('SELECT * FROM payment_transactions WHERE txn_ref = $1 FOR UPDATE', [txnRef]);
    const tx = txRes.rows[0];
    if (!tx) {
      await client.query('ROLLBACK');
      return { ok: false, code: '01', message: 'Order not found' };
    }
    if (tx.status === 'SUCCESS') {
      await client.query('COMMIT');
      return { ok: true, code: '02', message: 'Already confirmed', orderId: tx.order_id };
    }

    await client.query(
      `UPDATE payment_transactions
       SET status = 'SUCCESS', provider_txn_no = $2, response_code = $3, raw_response = $4, paid_at = NOW()
       WHERE id = $1`,
      [tx.id, providerTxnNo, responseCode, JSON.stringify(raw)],
    );
    await client.query(`UPDATE rental_orders SET status = 'PAID', updated_at = NOW() WHERE id = $1 AND status = 'PENDING_PAYMENT'`, [
      tx.order_id,
    ]);
    await client.query(
      `INSERT INTO order_events (order_id, from_status, to_status, note) VALUES ($1, 'PENDING_PAYMENT', 'PAID', 'Thanh toán thành công')`,
      [tx.order_id],
    );
    const orderInfoRes = await client.query('SELECT user_id, code FROM rental_orders WHERE id = $1', [tx.order_id]);
    await client.query('COMMIT');
    const orderInfo = orderInfoRes.rows[0];
    if (orderInfo) {
      await createNotification(
        orderInfo.user_id,
        'Thanh toán thành công',
        `Đơn ${orderInfo.code} đã thanh toán thành công ${Number(tx.amount || 0).toLocaleString('vi-VN')}đ qua ${tx.provider}.`,
        'PAYMENT',
      );
    }
    return { ok: true, code: '00', message: 'Confirm Success', orderId: tx.order_id };
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    return { ok: false, code: '99', message: error.message };
  } finally {
    client.release();
  }
}

router.post('/payments/:orderId/create', requireAuth, async (req, res) => {
  const orderId = Number(req.params.orderId);
  const provider = String(req.body.provider || 'VNPAY').toUpperCase();
  const orderRes = await pool.query('SELECT * FROM rental_orders WHERE id = $1 AND user_id = $2', [orderId, req.user.id]);
  const order = orderRes.rows[0];
  if (!order) return res.status(404).json({ message: 'Không tìm thấy đơn thuê.' });
  if (order.status !== 'PENDING_PAYMENT') {
    return res.status(400).json({ message: 'Đơn thuê này không ở trạng thái chờ thanh toán.' });
  }

  const txnRef = `GD-${Date.now()}-${order.id}`;
  const { rows } = await pool.query(
    `INSERT INTO payment_transactions (order_id, provider, purpose, txn_ref, amount, status)
     VALUES ($1, $2, 'RENTAL', $3, $4, 'PENDING') RETURNING *`,
    [order.id, provider, txnRef, order.total_amount],
  );

  if (provider === 'VNPAY' && isVnpayConfigured()) {
    const paymentUrl = buildVnpayUrl({
      txnRef,
      amount: order.total_amount,
      orderInfo: `Thanh toan don thue ${order.code}`,
      ipAddr: req.ip || '127.0.0.1',
    });
    return res.json({ transaction: rows[0], paymentUrl, mode: 'vnpay' });
  }

  return res.json({
    transaction: rows[0],
    mode: 'sandbox_local',
    message: 'Chưa cấu hình khóa VNPay/MoMo/ZaloPay Sandbox trong server/.env — dùng chế độ xác nhận Sandbox cục bộ.',
  });
});

router.post('/payments/sandbox/confirm', requireAuth, async (req, res) => {
  const txnRef = String(req.body.txnRef || '').trim();
  const success = req.body.success !== false;
  if (!txnRef) return res.status(400).json({ message: 'Thiếu mã giao dịch.' });

  if (!success) {
    await pool.query(
      `UPDATE payment_transactions SET status = 'FAILED', response_code = '24' WHERE txn_ref = $1`,
      [txnRef],
    );
    return res.json({ ok: false, status: 'FAILED', txnRef });
  }

  const result = await markPaymentSuccess(txnRef, `SBX-${Date.now()}`, '00', { sandbox: true });
  return res.json({ ok: result.ok, status: 'SUCCESS', txnRef, orderId: result.orderId });
});

router.get('/payments/vnpay/ipn', async (req, res) => {
  if (!verifyVnpaySignature(req.query)) {
    return res.json({ RspCode: '97', Message: 'Checksum failed' });
  }
  const txnRef = String(req.query.vnp_TxnRef || '');
  const rspCode = String(req.query.vnp_ResponseCode || '');
  if (rspCode === '00') {
    const r = await markPaymentSuccess(txnRef, String(req.query.vnp_TransactionNo || ''), rspCode, req.query);
    return res.json({ RspCode: r.code, Message: r.message });
  }
  await pool.query(
    `UPDATE payment_transactions SET status = 'FAILED', response_code = $2, raw_response = $3 WHERE txn_ref = $1`,
    [txnRef, rspCode, JSON.stringify(req.query)],
  );
  return res.json({ RspCode: '00', Message: 'Confirm Failed' });
});

router.get('/payments/vnpay/return', async (req, res) => {
  const clientUrl = process.env.CLIENT_URL || 'http://localhost:1234';
  const valid = verifyVnpaySignature(req.query);
  const rspCode = String(req.query.vnp_ResponseCode || '');
  const txnRef = encodeURIComponent(String(req.query.vnp_TxnRef || ''));
  if (valid && rspCode === '00') {
    return res.redirect(`${clientUrl}/payment/success?txnRef=${txnRef}`);
  }
  return res.redirect(`${clientUrl}/payment/failed?txnRef=${txnRef}`);
});

router.get('/admin/payments', requireAuth, requireRole('ROLE_ADMIN'), async (req, res) => {
  const status = String(req.query.status || '').toUpperCase();
  const q = String(req.query.q || '').trim();
  const conditions = [];
  const params = [];
  if (status && status !== 'ALL') {
    params.push(status);
    conditions.push(`p.status = $${params.length}`);
  }
  if (q) {
    params.push(`%${q}%`);
    conditions.push(`(p.txn_ref ILIKE $${params.length} OR o.code ILIKE $${params.length} OR u.full_name ILIKE $${params.length})`);
  }
  const whereSql = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const [listRes, statsRes] = await Promise.all([
    pool.query(
      `SELECT p.*, o.code AS order_code, u.full_name AS customer_name
       FROM payment_transactions p
       JOIN rental_orders o ON o.id = p.order_id
       JOIN users u ON u.id = o.user_id
       ${whereSql}
       ORDER BY p.created_at DESC`,
      params,
    ),
    pool.query(
      `SELECT
         COALESCE(SUM(amount) FILTER (WHERE status = 'SUCCESS'), 0)::bigint AS total_collected,
         COUNT(*) FILTER (WHERE status = 'SUCCESS')::int AS success_count,
         COUNT(*) FILTER (WHERE status = 'PENDING')::int AS pending_count,
         COALESCE(SUM(refunded_amount), 0)::bigint AS total_refunded
       FROM payment_transactions`,
    ),
  ]);
  return res.json({ transactions: listRes.rows, stats: statsRes.rows[0] });
});

router.get('/admin/payments/:id', requireAuth, requireRole('ROLE_ADMIN'), async (req, res) => {
  const { rows } = await pool.query(
    `SELECT p.*, o.code AS order_code, o.start_at, o.end_at, o.total_amount AS order_total, o.deposit_amount,
            u.full_name AS customer_name, u.phone AS customer_phone, v.name AS vehicle_name, v.license_plate
     FROM payment_transactions p
     JOIN rental_orders o ON o.id = p.order_id
     JOIN users u ON u.id = o.user_id
     JOIN vehicles v ON v.id = o.vehicle_id
     WHERE p.id = $1`,
    [Number(req.params.id)],
  );
  if (!rows[0]) return res.status(404).json({ message: 'Không tìm thấy giao dịch.' });
  return res.json({ transaction: rows[0] });
});

router.post('/admin/payments/:id/refund', requireAuth, requireRole('ROLE_ADMIN'), async (req, res) => {
  const id = Number(req.params.id);
  const { rows } = await pool.query('SELECT * FROM payment_transactions WHERE id = $1', [id]);
  if (!rows[0]) return res.status(404).json({ message: 'Không tìm thấy giao dịch.' });
  const refundAmount = Number(req.body.amount || rows[0].amount);
  await pool.query(
    `UPDATE payment_transactions SET status = 'REFUNDED', refunded_amount = $2 WHERE id = $1`,
    [id, refundAmount],
  );
  return res.json({ ok: true, refundedAmount });
});

export default router;
