import { Router } from 'express';
import { pool } from '../db.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/notifications', requireAuth, async (req, res) => {
  const { rows } = await pool.query(
    `SELECT id, title, message, notification_type, is_read, sent_at
     FROM notifications
     WHERE user_id = $1
     ORDER BY sent_at DESC
     LIMIT 30`,
    [req.user.id],
  );
  const unreadCount = rows.filter((r) => !r.is_read).length;
  return res.json({ notifications: rows, unreadCount });
});

router.patch('/notifications/:id/read', requireAuth, async (req, res) => {
  await pool.query('UPDATE notifications SET is_read = TRUE WHERE id = $1 AND user_id = $2', [req.params.id, req.user.id]);
  return res.json({ ok: true });
});

router.patch('/notifications/read-all', requireAuth, async (req, res) => {
  await pool.query('UPDATE notifications SET is_read = TRUE WHERE user_id = $1', [req.user.id]);
  return res.json({ ok: true });
});

export default router;
