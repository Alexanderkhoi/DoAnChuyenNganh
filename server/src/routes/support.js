import { Router } from 'express';
import { pool } from '../db.js';
import { optionalAuth, requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

router.post('/support/tickets', optionalAuth, async (req, res) => {
  const subject = String(req.body.subject || '').trim();
  const body = String(req.body.message || '').trim();
  const name = String(req.body.name || req.user?.full_name || '').trim();
  const email = String(req.body.email || req.user?.email || '').trim();
  if (!subject || !body) return res.status(400).json({ message: 'Vui lòng nhập tiêu đề và nội dung.' });

  const { rows } = await pool.query(
    `INSERT INTO support_tickets (user_id, name, email, subject) VALUES ($1,$2,$3,$4) RETURNING *`,
    [req.user?.id || null, name, email, subject],
  );
  await pool.query(
    `INSERT INTO support_messages (ticket_id, sender_id, sender_role, body) VALUES ($1,$2,$3,$4)`,
    [rows[0].id, req.user?.id || null, req.user?.role || 'GUEST', body],
  );
  return res.status(201).json({ ticket: rows[0] });
});

router.get('/support/tickets', requireAuth, requireRole('ROLE_STAFF', 'ROLE_ADMIN'), async (_req, res) => {
  const { rows } = await pool.query(
    `SELECT t.*, (SELECT body FROM support_messages m WHERE m.ticket_id = t.id ORDER BY m.created_at DESC LIMIT 1) AS last_message
     FROM support_tickets t ORDER BY t.updated_at DESC`,
  );
  return res.json({ tickets: rows });
});

router.get('/support/tickets/:id', requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  const tRes = await pool.query('SELECT * FROM support_tickets WHERE id = $1', [id]);
  if (!tRes.rows[0]) return res.status(404).json({ message: 'Không tìm thấy yêu cầu hỗ trợ.' });
  const mRes = await pool.query('SELECT * FROM support_messages WHERE ticket_id = $1 ORDER BY created_at ASC', [id]);
  return res.json({ ticket: tRes.rows[0], messages: mRes.rows });
});

router.post('/support/tickets/:id/messages', requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  const body = String(req.body.body || '').trim();
  if (!body) return res.status(400).json({ message: 'Nội dung không được để trống.' });
  const { rows } = await pool.query(
    `INSERT INTO support_messages (ticket_id, sender_id, sender_role, body) VALUES ($1,$2,$3,$4) RETURNING *`,
    [id, req.user.id, req.user.role, body],
  );
  await pool.query(`UPDATE support_tickets SET updated_at = NOW(), status = 'IN_PROGRESS' WHERE id = $1`, [id]);
  return res.status(201).json({ message: rows[0] });
});

export default router;
