import { pool } from '../db.js';

export async function createNotification(userId, title, message, type = 'SYSTEM') {
  if (!userId) return;
  try {
    await pool.query(
      `INSERT INTO notifications (id, user_id, title, message, notification_type, is_read, sent_at)
       VALUES (gen_random_uuid(), $1, $2, $3, $4, FALSE, NOW())`,
      [userId, title, message, type],
    );
  } catch (error) {
    console.error('Notification insert failed:', error.message);
  }
}
