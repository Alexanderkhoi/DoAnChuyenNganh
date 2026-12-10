import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { pool } from '../db.js';
import { optionalAuth, requireAuth, requireRole } from '../middleware/auth.js';
import { generateChatbotReply } from '../services/chatbot/llmProvider.js';

const router = Router();

router.get('/chat/settings', async (_req, res) => {
  const { rows } = await pool.query('SELECT enabled, greeting, suggested_questions, handoff_hours FROM chatbot_settings WHERE id = 1');
  return res.json({ settings: rows[0] || { enabled: true, greeting: 'Xin chào!', suggested_questions: [] } });
});

router.post('/chat/sessions', optionalAuth, async (req, res) => {
  const guestToken = req.cookies?.carent_guest || randomUUID();
  if (!req.cookies?.carent_guest) {
    res.cookie('carent_guest', guestToken, { httpOnly: true, sameSite: 'lax', maxAge: 30 * 24 * 60 * 60 * 1000 });
  }
  const publicId = randomUUID();
  const pageContext = String(req.body.pageContext || '/');
  const { rows } = await pool.query(
    `INSERT INTO chat_sessions (public_id, user_id, guest_token, page_context) VALUES ($1,$2,$3,$4) RETURNING *`,
    [publicId, req.user?.id || null, guestToken, pageContext],
  );
  return res.status(201).json({ session: rows[0] });
});

router.get('/chat/sessions/:publicId/messages', optionalAuth, async (req, res) => {
  const sRes = await pool.query('SELECT * FROM chat_sessions WHERE public_id = $1', [req.params.publicId]);
  if (!sRes.rows[0]) return res.status(404).json({ message: 'Không tìm thấy phiên chat.' });
  const mRes = await pool.query('SELECT * FROM chat_messages WHERE session_id = $1 ORDER BY created_at ASC', [sRes.rows[0].id]);
  return res.json({ session: sRes.rows[0], messages: mRes.rows });
});

router.post('/chat/sessions/:publicId/messages', optionalAuth, async (req, res) => {
  const content = String(req.body.content || '').trim();
  if (!content) return res.status(400).json({ message: 'Tin nhắn không được để trống.' });
  if (content.length > 1000) return res.status(400).json({ message: 'Tin nhắn tối đa 1.000 ký tự.' });

  const sRes = await pool.query('SELECT * FROM chat_sessions WHERE public_id = $1', [req.params.publicId]);
  const session = sRes.rows[0];
  if (!session) return res.status(404).json({ message: 'Không tìm thấy phiên chat.' });

  if (req.user && !session.user_id) {
    await pool.query('UPDATE chat_sessions SET user_id = $2 WHERE id = $1', [session.id, req.user.id]);
  }

  const userMsgRes = await pool.query(
    `INSERT INTO chat_messages (session_id, role, sender_id, content) VALUES ($1, 'user', $2, $3) RETURNING *`,
    [session.id, req.user?.id || null, content],
  );
  await pool.query('UPDATE chat_sessions SET last_message_at = NOW() WHERE id = $1', [session.id]);

  if (session.status === 'WAITING_STAFF' || session.status === 'STAFF') {
    return res.status(201).json({ userMessage: userMsgRes.rows[0], assistantMessage: null });
  }

  const [historyRes, settingsRes] = await Promise.all([
    pool.query('SELECT role, content FROM chat_messages WHERE session_id = $1 ORDER BY created_at ASC LIMIT 20', [session.id]),
    pool.query('SELECT * FROM chatbot_settings WHERE id = 1'),
  ]);

  const botResult = await generateChatbotReply({
    history: historyRes.rows.slice(0, -1),
    userMessage: content,
    settings: settingsRes.rows[0],
    context: { userId: req.user?.id || session.user_id, sessionId: session.id },
  });

  const botMsgRes = await pool.query(
    `INSERT INTO chat_messages (session_id, role, content, tool_payload) VALUES ($1, 'assistant', $2, $3) RETURNING *`,
    [session.id, botResult.reply, JSON.stringify({ cars: botResult.cars || [] })],
  );

  return res.status(201).json({
    userMessage: userMsgRes.rows[0],
    assistantMessage: botMsgRes.rows[0],
    cars: botResult.cars || [],
    handedOff: Boolean(botResult.handedOff),
  });
});

router.post('/chat/sessions/:publicId/handoff', optionalAuth, async (req, res) => {
  const { rows } = await pool.query(
    `UPDATE chat_sessions SET status = 'WAITING_STAFF', last_message_at = NOW() WHERE public_id = $1 RETURNING *`,
    [req.params.publicId],
  );
  if (!rows[0]) return res.status(404).json({ message: 'Không tìm thấy phiên chat.' });
  await pool.query(
    `INSERT INTO chat_messages (session_id, role, content) VALUES ($1, 'assistant', 'Yêu cầu của bạn đã được chuyển tới nhân viên hỗ trợ.')`,
    [rows[0].id],
  );
  return res.json({ session: rows[0] });
});

router.patch('/chat/messages/:id/feedback', async (req, res) => {
  const fb = String(req.body.feedback || '').toUpperCase();
  if (!['UP', 'DOWN'].includes(fb)) return res.status(400).json({ message: 'Đánh giá không hợp lệ.' });
  await pool.query('UPDATE chat_messages SET feedback = $2 WHERE id = $1', [Number(req.params.id), fb]);
  return res.json({ ok: true });
});

router.get('/staff/chats', requireAuth, requireRole('ROLE_STAFF', 'ROLE_ADMIN'), async (req, res) => {
  const status = String(req.query.status || '').toUpperCase();
  const params = [];
  let whereSql = '';
  if (status && status !== 'ALL') {
    params.push(status);
    whereSql = 'WHERE s.status = $1';
  }
  const { rows } = await pool.query(
    `SELECT s.*, u.full_name AS customer_name, u.email AS customer_email,
            (SELECT content FROM chat_messages m WHERE m.session_id = s.id ORDER BY m.created_at DESC LIMIT 1) AS last_message
     FROM chat_sessions s
     LEFT JOIN users u ON u.id = s.user_id
     ${whereSql}
     ORDER BY s.last_message_at DESC`,
    params,
  );
  return res.json({ sessions: rows });
});

router.post('/staff/chats/:id/assign', requireAuth, requireRole('ROLE_STAFF', 'ROLE_ADMIN'), async (req, res) => {
  const { rows } = await pool.query(
    `UPDATE chat_sessions SET status = 'STAFF', assigned_staff_id = $2 WHERE id = $1 RETURNING *`,
    [Number(req.params.id), req.user.id],
  );
  return res.json({ session: rows[0] });
});

router.post('/staff/chats/:id/messages', requireAuth, requireRole('ROLE_STAFF', 'ROLE_ADMIN'), async (req, res) => {
  const content = String(req.body.content || '').trim();
  if (!content) return res.status(400).json({ message: 'Nội dung không được để trống.' });
  const id = Number(req.params.id);
  const { rows } = await pool.query(
    `INSERT INTO chat_messages (session_id, role, sender_id, content) VALUES ($1, 'staff', $2, $3) RETURNING *`,
    [id, req.user.id, content],
  );
  await pool.query(`UPDATE chat_sessions SET status = 'STAFF', last_message_at = NOW() WHERE id = $1`, [id]);
  return res.status(201).json({ message: rows[0] });
});

router.post('/staff/chats/:id/close', requireAuth, requireRole('ROLE_STAFF', 'ROLE_ADMIN'), async (req, res) => {
  const { rows } = await pool.query(`UPDATE chat_sessions SET status = 'CLOSED' WHERE id = $1 RETURNING *`, [Number(req.params.id)]);
  return res.json({ session: rows[0] });
});

router.get('/admin/chatbot/settings', requireAuth, requireRole('ROLE_ADMIN'), async (_req, res) => {
  const [settingsRes, sessionsRes, statsRes] = await Promise.all([
    pool.query('SELECT * FROM chatbot_settings WHERE id = 1'),
    pool.query(
      `SELECT s.*, u.full_name AS customer_name,
              (SELECT COUNT(*)::int FROM chat_messages m WHERE m.session_id = s.id) AS message_count
       FROM chat_sessions s LEFT JOIN users u ON u.id = s.user_id ORDER BY s.last_message_at DESC LIMIT 30`,
    ),
    pool.query(
      `SELECT COUNT(*)::int AS total_sessions,
              COUNT(*) FILTER (WHERE status IN ('WAITING_STAFF','STAFF'))::int AS handoff_count,
              (SELECT COUNT(*)::int FROM chat_messages WHERE feedback = 'UP') AS thumbs_up,
              (SELECT COUNT(*)::int FROM chat_messages WHERE feedback = 'DOWN') AS thumbs_down
       FROM chat_sessions`,
    ),
  ]);
  return res.json({ settings: settingsRes.rows[0], sessions: sessionsRes.rows, stats: statsRes.rows[0] });
});

router.put('/admin/chatbot/settings', requireAuth, requireRole('ROLE_ADMIN'), async (req, res) => {
  const enabled = Boolean(req.body.enabled);
  const greeting = String(req.body.greeting || '').trim();
  const suggestedQuestions = Array.isArray(req.body.suggestedQuestions) ? req.body.suggestedQuestions : [];
  const systemPromptExtra = String(req.body.systemPromptExtra || '').trim();
  const handoffHours = String(req.body.handoffHours || '').trim();

  const { rows } = await pool.query(
    `UPDATE chatbot_settings
     SET enabled = $1, greeting = $2, suggested_questions = $3, system_prompt_extra = $4, handoff_hours = $5, updated_by = $6, updated_at = NOW()
     WHERE id = 1 RETURNING *`,
    [enabled, greeting, suggestedQuestions, systemPromptExtra, handoffHours, req.user.id],
  );
  return res.json({ settings: rows[0] });
});

export default router;
