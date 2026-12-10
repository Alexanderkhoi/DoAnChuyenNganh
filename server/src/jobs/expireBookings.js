import { pool } from '../db.js';

export function startExpireBookingsJob() {
  const run = async () => {
    try {
      const { rows } = await pool.query(
        `UPDATE rental_orders
         SET status = 'CANCELLED', updated_at = NOW()
         WHERE status = 'PENDING_PAYMENT' AND expires_at IS NOT NULL AND expires_at < NOW()
         RETURNING id`,
      );
      for (const row of rows) {
        await pool.query(
          `INSERT INTO order_events (order_id, from_status, to_status, note)
           VALUES ($1, 'PENDING_PAYMENT', 'CANCELLED', 'Tự động hủy do quá hạn thanh toán')`,
          [row.id],
        );
      }
    } catch (error) {
      console.error('expireBookings job error:', error.message);
    }
  };

  const timer = setInterval(run, 60 * 1000);
  timer.unref();
}
