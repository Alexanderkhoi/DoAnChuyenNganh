import { Router } from 'express';
import { pool } from '../db.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

router.get('/content/policies', async (_req, res) => {
  const { rows } = await pool.query('SELECT slug, title, body, updated_at FROM content_pages ORDER BY slug ASC');
  return res.json({ policies: rows });
});

router.get('/content/policies/:slug', async (req, res) => {
  const { rows } = await pool.query('SELECT slug, title, body, updated_at FROM content_pages WHERE slug = $1', [req.params.slug]);
  if (!rows[0]) return res.status(404).json({ message: 'Không tìm thấy nội dung.' });
  return res.json({ policy: rows[0] });
});

router.get('/content/contact', async (_req, res) => {
  const { rows } = await pool.query(`SELECT slug, title, body, updated_at FROM content_pages WHERE slug = 'lien-he'`);
  return res.json({ contact: rows[0] || { title: 'Thông tin liên hệ', body: '' } });
});

router.get('/content/faqs', async (_req, res) => {
  const { rows } = await pool.query('SELECT id, question, answer, sort_order FROM faqs ORDER BY sort_order ASC, id ASC');
  return res.json({ faqs: rows });
});

router.put('/admin/content/policies/:slug', requireAuth, requireRole('ROLE_ADMIN'), async (req, res) => {
  const title = String(req.body.title || '').trim();
  const body = String(req.body.body || '').trim();
  if (!title) return res.status(400).json({ message: 'Tiêu đề không được để trống.' });
  const { rows } = await pool.query(
    `INSERT INTO content_pages (slug, title, body, updated_by, updated_at)
     VALUES ($1, $2, $3, $4, NOW())
     ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, body = EXCLUDED.body, updated_by = EXCLUDED.updated_by, updated_at = NOW()
     RETURNING *`,
    [req.params.slug, title, body, req.user.id],
  );
  return res.json({ policy: rows[0] });
});

router.post('/admin/content/faqs', requireAuth, requireRole('ROLE_ADMIN'), async (req, res) => {
  const question = String(req.body.question || '').trim();
  const answer = String(req.body.answer || '').trim();
  if (!question || !answer) return res.status(400).json({ message: 'Vui lòng nhập câu hỏi và câu trả lời.' });
  const { rows } = await pool.query(
    'INSERT INTO faqs (question, answer, sort_order) VALUES ($1, $2, $3) RETURNING *',
    [question, answer, Number(req.body.sortOrder || 0)],
  );
  return res.status(201).json({ faq: rows[0] });
});

router.delete('/admin/content/faqs/:id', requireAuth, requireRole('ROLE_ADMIN'), async (req, res) => {
  await pool.query('DELETE FROM faqs WHERE id = $1', [Number(req.params.id)]);
  return res.json({ ok: true });
});

export default router;
